import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShoppingCart, Plus, Minus, Star, Clock, Calendar, UtensilsCrossed, Coffee, Pizza, Beef } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LiveChat } from "@/components/chat/LiveChat";
import { orderService, type PlaceOrderData } from "@/services/orderService";
import { OrderSlip } from "@/components/OrderSlip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Define an alternative premium 3-color combo palette (Midnight & Gold)
const THEME_COLORS = {
  primary: "#1B2A4A",
  secondary: "#C5A059",
  background: "#F5F7FA",
  textDark: "#111827",
  textLight: "#FFFFFF"
};

export default function CustomerApp() {
  const { toast } = useToast();
  const [cart, setCart] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false);
  const [orderType, setOrderType] = useState<'dine-in' | 'takeaway' | 'delivery' | 'drive_thru'>('dine-in');
  const [tableNumber, setTableNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [showOrderSlip, setShowOrderSlip] = useState(false);
  const [completedOrder, setCompletedOrder] = useState<any>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch categories
  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch menu items
  const { data: menuItems = [], isLoading: menuLoading } = useQuery({
    queryKey: ["menu-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch promotions
  const { data: promotions = [] } = useQuery({
    queryKey: ["active-promotions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotions")
        .select("*")
        .eq("active", true);
      if (error) throw error;
      return data || [];
    },
  });

  if (catLoading || menuLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: THEME_COLORS.background }}>
        <div className="text-center">
          <div className="text-6xl mb-4">🍽️</div>
          <p className="text-2xl font-semibold" style={{ color: THEME_COLORS.textDark }}>Loading Menu...</p>
          <p className="mt-2 opacity-70" style={{ color: THEME_COLORS.textDark }}>Please wait while we prepare your order</p>
        </div>
      </div>
    );
  }

  // Get unique categories for display
  const uniqueCategories = categories.filter(
    (category, index, self) =>
      index === self.findIndex((c) => c.id === category.id)
  );

  // Filter items by search
  const filteredItems = searchQuery
    ? menuItems.filter((item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : menuItems;

  const addToCart = (item: any) => {
    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      setCart(cart.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
    toast({ 
      title: "Added to cart", 
      description: `${item.name} added successfully`,
      style: { backgroundColor: THEME_COLORS.primary, color: THEME_COLORS.textLight, borderColor: THEME_COLORS.primary }
    });
  };

  const removeFromCart = (itemId: string) => {
    const existing = cart.find((c) => c.id === itemId);
    if (existing && existing.quantity > 1) {
      setCart(cart.map((c) => (c.id === itemId ? { ...c, quantity: c.quantity - 1 } : c)));
    } else {
      setCart(cart.filter((c) => c.id !== itemId));
    }
  };

  const total = cart.reduce((sum, item) => sum + (item.price || item.base_price) * item.quantity, 0);

  const getCategoryIcon = (categoryName: string) => {
    const icons: Record<string, any> = {
      'Beverages': Coffee,
      'Drinks': Coffee,
      'Pizza': Pizza,
      'Burgers': Beef,
      'Food': UtensilsCrossed,
      'Main Course': UtensilsCrossed,
    };
    return icons[categoryName] || UtensilsCrossed;
  };

  const calculateOrderTotals = (items: any[]) => {
    const subtotal = items.reduce((sum, item) => sum + (item.price || item.base_price) * item.quantity, 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Please add items to your cart before placing an order",
        variant: "destructive",
      });
      return;
    }

    setIsPlacingOrder(true);
    try {
      const branchId = await orderService.getBranchId();
      if (!branchId) {
        throw new Error("No active branch found");
      }

      const orderData: PlaceOrderData = {
        items: cart.map(item => ({
          id: item.id,
          quantity: item.quantity,
          price: item.price || item.base_price || 0,
          menu_item_id: item.id,
          special_instructions: item.special_instructions || '',
        })),
        order_type: orderType,
        branch_id: branchId,
        table_number: orderType === 'dine-in' ? tableNumber : undefined,
        customer_name: customerName || undefined,
        customer_phone: customerPhone || undefined,
        special_instructions: specialInstructions || undefined,
      };

      console.log('Placing order with data:', orderData);

      const result = await orderService.placeOrder(orderData);

      if (result.success) {
        const { subtotal, tax, total } = calculateOrderTotals(cart);
        setCompletedOrder({
          orderNumber: result.order.order_number,
          orderType: orderType,
          items: cart.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity,
            price: item.price || item.base_price || 0,
          })),
          subtotal,
          tax,
          total,
          customerName: customerName || 'Guest',
          tableNumber: tableNumber || undefined,
          paymentMethod: 'Cash',
          orderDate: new Date().toLocaleString(),
        });
        
        setCart([]);
        setIsOrderDialogOpen(false);
        setShowOrderSlip(true);
        
        setTableNumber('');
        setCustomerName('');
        setCustomerPhone('');
        setSpecialInstructions('');
        
        toast({
          title: "Order Placed Successfully! 🎉",
          description: `Order #${result.order.order_number} has been sent to the kitchen`,
          style: { backgroundColor: THEME_COLORS.primary, color: THEME_COLORS.textLight },
        });
      }
    } catch (error: any) {
      console.error('Error placing order:', error);
      toast({
        title: "Failed to place order",
        description: error.message || "Please try again",
        variant: "destructive",
      });
    } finally {
      setIsPlacingOrder(false);
    }
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: THEME_COLORS.background }}>
      {/* Header */}
      <div className="sticky top-0 z-10 p-4 shadow-lg" style={{ backgroundColor: THEME_COLORS.primary, color: THEME_COLORS.textLight }}>
        <div className="container-responsive">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">🍽️ Restaurant Menu</h1>
              <p className="text-sm opacity-90 mt-1" style={{ color: THEME_COLORS.secondary }}>Fresh & Delicious</p>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5" style={{ color: THEME_COLORS.secondary }} />
                  <span className="font-semibold text-xl">
                    {currentTime.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm opacity-90">
                  <Calendar className="h-4 w-4" style={{ color: THEME_COLORS.secondary }} />
                  <span>
                    {currentTime.toLocaleDateString([], {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
              <Badge variant="secondary" className="border-0" style={{ backgroundColor: "rgba(255,255,255,0.15)", color: THEME_COLORS.textLight }}>
                {menuItems.length} Items
              </Badge>
            </div>
          </div>
          
          <Input
            placeholder="🔍 Search menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="mt-4 border-0 focus:ring-2 placeholder:text-white/50"
            style={{ backgroundColor: "rgba(255,255,255,0.1)", color: THEME_COLORS.textLight, ["--tw-ring-color" as any]: THEME_COLORS.secondary }}
          />
        </div>
      </div>

      {/* Promotions */}
      {promotions.length > 0 && (
        <div className="p-4 shadow-md text-white" style={{ backgroundColor: THEME_COLORS.primary, borderTop: `1px solid rgba(255,255,255,0.1)` }}>
          <div className="container-responsive">
            <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
              <Badge style={{ backgroundColor: THEME_COLORS.secondary, color: THEME_COLORS.primary }} className="whitespace-nowrap border-0 font-bold">
                🎉 Special Offers
              </Badge>
              {promotions.slice(0, 3).map((promo) => (
                <div key={promo.id} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="font-semibold" style={{ color: THEME_COLORS.background }}>{promo.name}</span>
                  <Badge variant="secondary" className="border-0" style={{ backgroundColor: "rgba(255,255,255,0.15)", color: THEME_COLORS.secondary }}>
                    {promo.promotion_type === "percentage"
                      ? `${promo.discount_value ?? 0}% OFF`
                      : `Rs. ${promo.discount_value ?? 0} OFF`}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Cart Summary */}
      {cart.length > 0 && (
        <div className="sticky top-[140px] z-10 p-4 shadow-md border-b" style={{ backgroundColor: THEME_COLORS.background, borderColor: "rgba(0,0,0,0.05)" }}>
          <div className="container-responsive">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-full" style={{ backgroundColor: `${THEME_COLORS.primary}15` }}>
                  <ShoppingCart className="h-5 w-5" style={{ color: THEME_COLORS.primary }} />
                </div>
                <div>
                  <span className="font-semibold" style={{ color: THEME_COLORS.textDark }}>{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span>
                  <span className="text-sm opacity-70 ml-2" style={{ color: THEME_COLORS.textDark }}>({cart.length} unique)</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xl font-bold" style={{ color: THEME_COLORS.primary }}>Rs. {total.toFixed(2)}</span>
                <Badge variant="secondary" className="border-0" style={{ backgroundColor: THEME_COLORS.secondary, color: THEME_COLORS.primary }}>
                  {cart.length} items
                </Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Menu Items */}
      <ScrollArea className={`h-[calc(100vh-${cart.length > 0 ? '280px' : '180px'})]`}>
        <div className="container-responsive py-6">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-semibold" style={{ color: THEME_COLORS.textDark }}>No items found</h3>
              <p className="opacity-70 mt-2" style={{ color: THEME_COLORS.textDark }}>Try adjusting your search</p>
            </div>
          ) : searchQuery ? (
            <div className="grid-responsive">
              {filteredItems.map((item) => (
                <MenuItemCard 
                  key={item.id} 
                  item={item} 
                  category={categories.find(c => c.id === item.category_id)}
                  onAddToCart={addToCart}
                />
              ))}
            </div>
          ) : (
            uniqueCategories.map((category) => {
              const categoryItems = menuItems.filter(
                (item) => item.category_id === category.id
              );
              
              if (categoryItems.length === 0) return null;
              
              return (
                <div key={category.id} className="mb-12">
                  <div className="flex items-center gap-4 mb-6">
                    <div
                      className="w-2 h-10 rounded-full"
                      style={{ backgroundColor: category.color || THEME_COLORS.secondary }}
                    />
                    <h2 className="text-3xl font-bold" style={{ color: THEME_COLORS.textDark }}>
                      {category.name}
                    </h2>
                    <Badge variant="secondary" className="border-0 bg-black/5" style={{ color: THEME_COLORS.textDark }}>
                      {categoryItems.length} items
                    </Badge>
                  </div>
                  
                  <div className="grid-responsive">
                    {categoryItems.map((item) => (
                      <MenuItemCard 
                        key={item.id} 
                        item={item} 
                        category={category}
                        onAddToCart={addToCart}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Cart Details - Fixed bottom */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 border-t shadow-2xl bg-white" style={{ borderColor: "rgba(0,0,0,0.08)" }}>
          <div className="container-responsive py-4">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between md:justify-start md:gap-8">
                  <span className="font-semibold" style={{ color: THEME_COLORS.textDark }}>Your Order</span>
                  <Badge variant="secondary" className="border-0 bg-black/5" style={{ color: THEME_COLORS.textDark }}>
                    {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                  </Badge>
                </div>
              </div>
              
              <ScrollArea className="flex-1 max-h-32">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pr-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-2 rounded-lg bg-black/[0.03]">
                      <span className="text-sm font-medium truncate flex-1" style={{ color: THEME_COLORS.textDark }}>
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1 ml-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFromCart(item.id)}
                          className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive text-neutral-500"
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-semibold" style={{ color: THEME_COLORS.textDark }}>
                          {item.quantity}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => addToCart(item)}
                          className="h-7 w-7 p-0 hover:bg-black/5"
                          style={{ color: THEME_COLORS.primary }}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <div className="flex items-center gap-4 md:flex-shrink-0">
                <div className="text-right">
                  <span className="text-sm opacity-60" style={{ color: THEME_COLORS.textDark }}>Total</span>
                  <p className="text-2xl font-bold" style={{ color: THEME_COLORS.primary }}>Rs. {total.toFixed(2)}</p>
                </div>
                <Button 
                  onClick={() => setIsOrderDialogOpen(true)}
                  className="shadow-lg hover:shadow-xl transition-all duration-300 px-8 font-semibold border-0 text-white"
                  size="lg"
                  style={{ backgroundColor: THEME_COLORS.secondary }}
                >
                  Place Order
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Order Dialog */}
      <Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Place Your Order</DialogTitle>
            <DialogDescription>
              Confirm your order details before sending to the kitchen.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="order-type">Order Type</Label>
              <Select value={orderType} onValueChange={(value: any) => setOrderType(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select order type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dine-in">Dine In</SelectItem>
                  <SelectItem value="takeaway">Takeaway</SelectItem>
                  <SelectItem value="delivery">Delivery</SelectItem>
                  <SelectItem value="drive_thru">Drive Thru</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {orderType === 'dine-in' && (
              <div className="space-y-2">
                <Label htmlFor="table-number">Table Number</Label>
                <Input
                  id="table-number"
                  placeholder="Enter table number"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                />
              </div>
            )}

            {(orderType === 'delivery' || orderType === 'takeaway' || orderType === 'drive_thru') && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="customer-name">Customer Name</Label>
                  <Input
                    id="customer-name"
                    placeholder="Enter your name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customer-phone">Phone Number</Label>
                  <Input
                    id="customer-phone"
                    placeholder="Enter phone number"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label htmlFor="special-instructions">Special Instructions</Label>
              <Input
                id="special-instructions"
                placeholder="Any special requests?"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
              />
            </div>

            <div className="pt-4 border-t">
              <div className="flex justify-between items-center">
                <span className="font-semibold">Order Summary</span>
                <span className="text-sm text-muted-foreground">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                </span>
              </div>
              <div className="flex justify-between items-center mt-2">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-xl font-bold" style={{ color: THEME_COLORS.primary }}>
                  Rs. {total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOrderDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handlePlaceOrder}
              disabled={isPlacingOrder}
              className="shadow-lg hover:shadow-xl transition-all duration-300 font-semibold border-0 text-white"
              style={{ backgroundColor: THEME_COLORS.secondary }}
            >
              {isPlacingOrder ? 'Placing Order...' : 'Confirm Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Slip */}
      {showOrderSlip && completedOrder && (
        <OrderSlip
          isOpen={showOrderSlip}
          onClose={() => setShowOrderSlip(false)}
          orderNumber={completedOrder.orderNumber}
          orderType={completedOrder.orderType}
          items={completedOrder.items}
          subtotal={completedOrder.subtotal}
          tax={completedOrder.tax}
          total={completedOrder.total}
          customerName={completedOrder.customerName}
          tableNumber={completedOrder.tableNumber}
          orderDate={completedOrder.orderDate}
          paymentMethod={completedOrder.paymentMethod}
        />
      )}

      {/* Live Chat Support */}
      <LiveChat senderType="customer" />
    </div>
  );
}

// Menu Item Card Component
function MenuItemCard({ item, category, onAddToCart }: any) {
  const CategoryIcon = category?.name ? 
    (category.name.includes('Beverage') || category.name.includes('Drink') ? Coffee :
     category.name.includes('Pizza') ? Pizza :
     category.name.includes('Burger') ? Beef : UtensilsCrossed) 
    : UtensilsCrossed;

  return (
    <Card className="overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-[1.02] border-0 bg-white shadow-sm">
      {item.image_url ? (
        <div className="relative h-48 overflow-hidden">
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
          />
          {category && (
            <Badge 
              className="absolute top-3 right-3 shadow-lg border-0 text-white"
              style={{ backgroundColor: category.color || THEME_COLORS.primary }}
            >
              <CategoryIcon className="h-3 w-3 mr-1" />
              {category.name}
            </Badge>
          )}
        </div>
      ) : (
        <div className="relative h-48 flex items-center justify-center bg-black/[0.02]">
          <span className="text-6xl">
            {item.name.toLowerCase().includes("pizza") ? "🍕" :
             item.name.toLowerCase().includes("burger") ? "🍔" :
             item.name.toLowerCase().includes("coffee") ? "☕" :
             item.name.toLowerCase().includes("tea") ? "🍵" : "🍽️"}
          </span>
          {category && (
            <Badge 
              className="absolute top-3 right-3 shadow-lg border-0 text-white"
              style={{ backgroundColor: category.color || THEME_COLORS.primary }}
            >
              {category.name}
            </Badge>
          )}
        </div>
      )}
      
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-lg line-clamp-1" style={{ color: THEME_COLORS.textDark }}>
              {item.name}
            </h3>
            {item.description && (
              <p className="text-sm line-clamp-2 mt-1 opacity-70" style={{ color: THEME_COLORS.textDark }}>
                {item.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 ml-2" style={{ color: THEME_COLORS.secondary }}>
            <Star className="h-4 w-4 fill-current" />
            <span className="text-sm font-medium" style={{ color: THEME_COLORS.textDark }}>4.5</span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-black/[0.06]">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-2xl font-bold" style={{ color: THEME_COLORS.primary }}>
                Rs. {(item.price || item.base_price || 0).toFixed(2)}
              </span>
              {item.discounted_price && (
                <span className="text-sm line-through ml-2 opacity-50" style={{ color: THEME_COLORS.textDark }}>
                  Rs. {item.discounted_price.toFixed(2)}
                </span>
              )}
            </div>
            <Button 
              onClick={() => onAddToCart(item)} 
              size="lg"
              className="shadow-lg hover:shadow-xl transition-all duration-300 text-white border-0"
              style={{ backgroundColor: THEME_COLORS.primary }}
            >
              <Plus className="h-5 w-5 mr-2" />
              Add
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}