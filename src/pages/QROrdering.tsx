import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShoppingCart, Plus, Minus, Check } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LiveChat } from "@/components/chat/LiveChat";
import { z } from "zod";

const customerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  phone: z.string().trim().regex(/^\+?[0-9]{10,15}$/, "Invalid phone number (must be 10-15 digits)"),
});

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image_url?: string;
}

export default function QROrdering() {
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);

  const tableId = searchParams.get("table");
  const branchId = searchParams.get("branch");

  const { data: table } = useQuery({
    queryKey: ["table", tableId],
    queryFn: async () => {
      if (!tableId) return null;
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*, branches(*)")
        .eq("id", tableId)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!tableId,
  });

  const { data: menuItems = [] } = useQuery({
    queryKey: ["menu-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, categories(*)")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      // Validate customer input
      const validationResult = customerSchema.safeParse({
        name: customerName,
        phone: customerPhone,
      });

      if (!validationResult.success) {
        const errors = validationResult.error.errors.map(e => e.message).join(", ");
        throw new Error(errors);
      }

      // Create or get customer
      let customer;
      const { data: existingCustomer } = await supabase
        .from("customers")
        .select("*")
        .eq("phone", customerPhone)
        .single();

      if (existingCustomer) {
        customer = existingCustomer;
      } else {
        const { data: newCustomer, error: customerError } = await supabase
          .from("customers")
          .insert({ name: customerName, phone: customerPhone })
          .select()
          .single();
        if (customerError) throw customerError;
        customer = newCustomer;
      }

      // Calculate totals
      const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const taxAmount = subtotal * 0.16;
      const totalAmount = subtotal + taxAmount;

      // Get any staff user as cashier for QR orders
      const { data: anyStaffUser } = await supabase
        .from("profiles")
        .select("id")
        .limit(1)
        .single();

      if (!anyStaffUser) {
        throw new Error("No staff users found in system");
      }

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({
          customer_id: customer.id,
          customer_name: customerName,
          table_id: tableId,
          branch_id: branchId,
          order_type: "dine_in",
          cashier_id: anyStaffUser.id,
          subtotal_before_discount: subtotal,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          status: "pending",
        })
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = cart.map((item) => ({
        order_id: order.id,
        menu_item_id: item.id,
        quantity: item.quantity,
        unit_price: item.price,
        subtotal: item.price * item.quantity,
      }));

      const { error: itemsError } = await supabase.from("order_items").insert(orderItems);
      if (itemsError) throw itemsError;

      return order;
    },
    onSuccess: () => {
      toast({ title: "Order placed successfully!" });
      setOrderPlaced(true);
      setCart([]);
    },
    onError: (error: any) => {
      toast({ title: "Failed to place order", description: error.message, variant: "destructive" });
    },
  });

  const addToCart = (item: any) => {
    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      setCart(cart.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
    } else {
      setCart([...cart, { id: item.id, name: item.name, price: item.base_price, quantity: 1, image_url: item.image_url }]);
    }
  };

  const removeFromCart = (itemId: string) => {
    const existing = cart.find((c) => c.id === itemId);
    if (existing && existing.quantity > 1) {
      setCart(cart.map((c) => (c.id === itemId ? { ...c, quantity: c.quantity - 1 } : c)));
    } else {
      setCart(cart.filter((c) => c.id !== itemId));
    }
  };

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = total * 0.16;
  const grandTotal = total + tax;

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="p-8 text-center max-w-md">
          <div className="h-16 w-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Order Placed!</h1>
          <p className="text-muted-foreground mb-4">
            Your order has been sent to the kitchen. We'll bring it to your table shortly.
          </p>
          <Button onClick={() => setOrderPlaced(false)} variant="outline" className="w-full">
            Order More
          </Button>
        </Card>
        <LiveChat senderType="customer" customerId={customerPhone} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="container mx-auto">
          <h1 className="text-2xl font-bold">
            {table ? `Table ${table.table_number}` : "Order Menu"}
          </h1>
          {table && (
            <p className="text-sm opacity-90">{table.branches?.branch_name}</p>
          )}
        </div>
      </div>

      <div className="container mx-auto p-4 pb-32">
        {!customerName && (
          <Card className="p-4 mb-4">
            <h3 className="font-semibold mb-3">Your Details</h3>
            <div className="space-y-2">
              <Input
                placeholder="Your name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
              />
              <Input
                placeholder="Phone number"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
              />
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {menuItems.map((item) => (
            <Card key={item.id} className="overflow-hidden">
              {item.image_url && (
                <img src={item.image_url} alt={item.name} className="w-full h-40 object-cover" />
              )}
              <div className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h3 className="font-semibold">{item.name}</h3>
                    <Badge variant="secondary">{item.categories?.name}</Badge>
                  </div>
                  <span className="text-lg font-bold">Rs. {item.base_price}</span>
                </div>
                <Button onClick={() => addToCart(item)} size="sm" className="w-full">
                  <Plus className="h-4 w-4 mr-1" />
                  Add to Order
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-4 shadow-lg">
          <div className="container mx-auto">
            <ScrollArea className="max-h-32 mb-3">
              {cart.map((item) => (
                <div key={item.id} className="flex items-center justify-between py-2">
                  <span className="text-sm">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => removeFromCart(item.id)}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-8 text-center">{item.quantity}</span>
                    <Button size="sm" variant="outline" onClick={() => addToCart(item)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                    <span className="w-20 text-right font-semibold">Rs. {(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </ScrollArea>
            <div className="space-y-1 mb-3 text-sm">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>Rs. {total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Tax (16%)</span>
                <span>Rs. {tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-base">
                <span>Total</span>
                <span>Rs. {grandTotal.toFixed(2)}</span>
              </div>
            </div>
            <Button
              onClick={() => placeOrderMutation.mutate()}
              disabled={!customerName || !customerPhone}
              className="w-full"
              size="lg"
            >
              Place Order
            </Button>
          </div>
        </div>
      )}

      <LiveChat senderType="customer" customerId={customerPhone} />
    </div>
  );
}
