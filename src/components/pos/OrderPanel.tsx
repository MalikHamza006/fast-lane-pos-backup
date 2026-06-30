import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Trash2, ShoppingCart } from "lucide-react";

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

interface OrderPanelProps {
  items: OrderItem[];
  onRemoveItem: (id: string) => void;
  onCheckout: () => void;
  onClearOrder: () => void;
}

export const OrderPanel = ({ items, onRemoveItem, onCheckout, onClearOrder }: OrderPanelProps) => {
  const subtotal = items.reduce((sum, item) => sum + item.subtotal, 0);
  const tax = subtotal * 0.16; // 16% tax
  const total = subtotal + tax;

  return (
    <Card className="flex flex-col h-full shadow-2xl">
      <div className="p-6 bg-gradient-to-r from-primary to-accent">
        <div className="flex items-center gap-2 text-primary-foreground">
          <ShoppingCart className="w-6 h-6" />
          <h2 className="text-2xl font-bold">Current Order</h2>
        </div>
        <Badge variant="secondary" className="mt-2">
          {items.length} item{items.length !== 1 ? "s" : ""}
        </Badge>
      </div>

      <ScrollArea className="flex-1 p-4">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
            <ShoppingCart className="w-16 h-16 mb-4 opacity-20" />
            <p className="text-lg">No items yet</p>
            <p className="text-sm">Select items from the menu</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
              >
                <div className="flex-1">
                  <p className="font-semibold text-base">{item.name}</p>
                  <p className="text-sm text-muted-foreground">
                    Qty: {item.quantity} × Rs {item.unit_price}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-bold text-lg">Rs {item.subtotal}</p>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => onRemoveItem(item.id)}
                    className="hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {items.length > 0 && (
        <>
          <Separator />
          <div className="p-6 space-y-3">
            <div className="flex justify-between text-base">
              <span>Subtotal</span>
              <span className="font-semibold">Rs {subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base">
              <span>Tax (16%)</span>
              <span className="font-semibold">Rs {tax.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-xl font-bold">
              <span>Total</span>
              <span className="text-primary">Rs {total.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-4">
              <Button variant="outline" onClick={onClearOrder} size="lg">
                Clear
              </Button>
              <Button onClick={onCheckout} size="lg" className="text-lg font-bold">
                Checkout
              </Button>
            </div>
          </div>
        </>
      )}
    </Card>
  );
};
