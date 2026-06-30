import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { toast } from "sonner";
import { ShoppingCart, AlertTriangle, TrendingDown, Bell, CheckCircle } from "lucide-react";
import { subDays } from "date-fns";

export function SmartReordering() {
  const queryClient = useQueryClient();

  const { data: lowStockItems = [] } = useQuery({
    queryKey: ["low-stock-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_components")
        .select("*")
        .order("current_stock");

      if (error) throw error;

      return data.filter((item) => item.current_stock <= item.min_stock_alert);
    },
  });

  const { data: orderHistory = [] } = useQuery({
    queryKey: ["order-history-forecast"],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30);
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items (
            *,
            menu_items (
              recipes (
                inventory_component_id,
                quantity_used
              )
            )
          )
        `)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .eq("status", "completed");

      if (error) throw error;
      return data || [];
    },
  });

  const calculateReorderQuantity = (item: any) => {
    let totalUsed = 0;
    orderHistory.forEach((order) => {
      order.order_items?.forEach((orderItem: any) => {
        orderItem.menu_items?.recipes?.forEach((recipe: any) => {
          if (recipe.inventory_component_id === item.id) {
            totalUsed += recipe.quantity_used * orderItem.quantity;
          }
        });
      });
    });

    const dailyUsage = totalUsed / 30;
    const daysToRestock = 14; // Restock for 2 weeks
    const safetyStock = dailyUsage * 3; // 3 days safety buffer
    const reorderQty = Math.ceil(dailyUsage * daysToRestock + safetyStock - item.current_stock);

    return {
      dailyUsage: dailyUsage.toFixed(2),
      reorderQuantity: Math.max(reorderQty, item.min_stock_alert * 2),
      estimatedCost: Math.max(reorderQty, item.min_stock_alert * 2) * item.cost_per_unit,
    };
  };

  const createNotificationMutation = useMutation({
    mutationFn: async (items: any[]) => {
      const totalCost = items.reduce((sum, item) => sum + item.estimatedCost, 0);
      
      const { error } = await supabase.from("notifications").insert({
        notification_type: "low_inventory",
        title: "Purchase Order Required",
        message: `${items.length} items need reordering. Total estimated cost: Rs. ${totalCost.toFixed(0)}`,
        data: { items: items.map(i => ({ id: i.id, name: i.name, quantity: i.reorderQuantity })) },
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Reorder notification created");
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: () => toast.error("Failed to create notification"),
  });

  const generatePurchaseOrder = () => {
    const itemsWithQuantities = lowStockItems.map((item) => ({
      ...item,
      ...calculateReorderQuantity(item),
    }));

    createNotificationMutation.mutate(itemsWithQuantities);
  };

  const criticalItems = lowStockItems.filter((item) => item.current_stock <= item.min_stock_alert * 0.5);
  const totalReorderCost = lowStockItems.reduce((sum, item) => {
    const calc = calculateReorderQuantity(item);
    return sum + calc.estimatedCost;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-destructive/10 to-destructive/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div className="text-2xl font-bold">{criticalItems.length}</div>
            </div>
            <div className="text-sm text-muted-foreground">Critical Stock Items</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-warning/10 to-warning/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <TrendingDown className="h-5 w-5 text-warning" />
              <div className="text-2xl font-bold">{lowStockItems.length}</div>
            </div>
            <div className="text-sm text-muted-foreground">Items Need Reordering</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <ShoppingCart className="h-5 w-5 text-primary" />
              <div className="text-2xl font-bold">Rs. {totalReorderCost.toFixed(0)}</div>
            </div>
            <div className="text-sm text-muted-foreground">Estimated Reorder Cost</div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {criticalItems.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>{criticalItems.length} items</strong> are critically low (below 50% of minimum stock)
          </AlertDescription>
        </Alert>
      )}

      {/* Generate Purchase Order */}
      {lowStockItems.length > 0 && (
        <Card className="bg-gradient-to-r from-primary/5 to-accent/5">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5" />
                Smart Purchase Order
              </span>
              <Button onClick={generatePurchaseOrder} className="gap-2">
                <Bell className="h-4 w-4" />
                Generate Order Notification
              </Button>
            </CardTitle>
            <CardDescription>
              AI-powered reorder recommendations based on 30-day consumption patterns
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Reorder List */}
      <Card>
        <CardHeader>
          <CardTitle>Recommended Reorder List</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {lowStockItems.map((item) => {
              const calc = calculateReorderQuantity(item);
              const isCritical = item.current_stock <= item.min_stock_alert * 0.5;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-lg border ${
                    isCritical ? "bg-destructive/5 border-destructive/30" : "bg-muted/50"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold">{item.name}</h4>
                        {isCritical && (
                          <Badge variant="destructive" className="animate-pulse">
                            CRITICAL
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Current: {item.current_stock} {item.unit} | Min: {item.min_stock_alert} {item.unit}
                      </p>
                    </div>
                    <Badge variant="outline">
                      Daily: {calc.dailyUsage} {item.unit}
                    </Badge>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Recommended Qty:</span>
                      <p className="font-bold text-lg">
                        {calc.reorderQuantity} {item.unit}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Unit Cost:</span>
                      <p className="font-semibold">Rs. {item.cost_per_unit}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total Cost:</span>
                      <p className="font-bold text-lg text-primary">
                        Rs. {calc.estimatedCost.toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            {lowStockItems.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-success" />
                <p className="text-lg font-semibold">All stock levels are healthy!</p>
                <p className="text-sm">No reordering needed at this time</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
