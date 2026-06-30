import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { BarcodeScanner } from "@/components/inventory/BarcodeScanner";
import { toast } from "sonner";
import { TrendingDown, TrendingUp, AlertTriangle, Package, Calendar, Scan } from "lucide-react";
import { subDays } from "date-fns";

export function InventoryManagement() {
  const queryClient = useQueryClient();
  const [restockAmounts, setRestockAmounts] = useState<Record<string, number>>({});
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [searchBarcode, setSearchBarcode] = useState("");

  const { data: inventory = [], refetch } = useQuery({
    queryKey: ["inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_components")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: orderHistory = [] } = useQuery({
    queryKey: ["order-history-30days"],
    queryFn: async () => {
      const thirtyDaysAgo = subDays(new Date(), 30);
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items (
            *,
            menu_items (
              *,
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

  const getForecastData = (componentId: string) => {
    let totalUsed = 0;
    orderHistory.forEach((order) => {
      order.order_items?.forEach((item: any) => {
        item.menu_items?.recipes?.forEach((recipe: any) => {
          if (recipe.inventory_component_id === componentId) {
            totalUsed += recipe.quantity_used * item.quantity;
          }
        });
      });
    });

    const dailyAverage = totalUsed / 30;
    const component = inventory.find((i) => i.id === componentId);
    const daysRemaining = component ? Math.floor(component.current_stock / dailyAverage) : 0;

    return {
      totalUsed30Days: totalUsed,
      dailyAverage: dailyAverage.toFixed(2),
      daysRemaining: isFinite(daysRemaining) ? daysRemaining : "∞",
      trend: dailyAverage > 0 ? "increasing" : "stable",
    };
  };

  const lowStockItems = inventory.filter(
    (item) => item.current_stock <= item.min_stock_alert
  );

  const restockMutation = useMutation({
    mutationFn: async ({ itemId, amount }: { itemId: string; amount: number }) => {
      const item = inventory.find((i) => i.id === itemId);
      if (!item) throw new Error("Item not found");

      const { error } = await supabase
        .from("inventory_components")
        .update({
          current_stock: item.current_stock + amount,
          last_restocked_at: new Date().toISOString(),
        })
        .eq("id", itemId);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Inventory restocked successfully");
      refetch();
      setRestockAmounts({});
    },
    onError: () => toast.error("Failed to restock inventory"),
  });

  const handleRestock = (itemId: string, amount: number) => {
    if (amount > 0) {
      restockMutation.mutate({ itemId, amount });
    }
  };

  const handleBarcodeSearch = (barcode: string) => {
    setSearchBarcode(barcode);
    setIsScannerOpen(false);
    
    const foundItem = inventory.find((item) => item.barcode === barcode);
    if (foundItem) {
      toast.success(`Found: ${foundItem.name}`);
      // Scroll to item
      setTimeout(() => {
        const element = document.getElementById(`item-${foundItem.id}`);
        element?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 100);
    } else {
      toast.error("Item not found with this barcode");
    }
  };

  const filteredInventory = searchBarcode
    ? inventory.filter((item) => item.barcode === searchBarcode)
    : inventory;

  return (
    <div className="space-y-6">
      <BarcodeScanner
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleBarcodeSearch}
      />

      <div className="grid md:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-destructive/10 to-destructive/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <div className="text-2xl font-bold">{lowStockItems.length}</div>
            </div>
            <div className="text-sm text-muted-foreground">Low Stock Items</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-warning/10 to-warning/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Calendar className="h-5 w-5 text-warning" />
              <div className="text-2xl font-bold">
                {inventory.filter((i) => {
                  const forecast = getForecastData(i.id);
                  return typeof forecast.daysRemaining === "number" && forecast.daysRemaining <= 7;
                }).length}
              </div>
            </div>
            <div className="text-sm text-muted-foreground">Need Restock (7 days)</div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-success/10 to-success/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Package className="h-5 w-5 text-success" />
              <div className="text-2xl font-bold">{inventory.length}</div>
            </div>
            <div className="text-sm text-muted-foreground">Total Components</div>
          </CardContent>
        </Card>
      </div>

      {lowStockItems.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>{lowStockItems.length} items</strong> are below minimum stock level
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Inventory & Forecasting
              </CardTitle>
              <CardDescription>Real-time stock levels with 30-day consumption forecasting</CardDescription>
            </div>
            <div className="flex gap-2">
              {searchBarcode && (
                <Button variant="outline" onClick={() => setSearchBarcode("")}>
                  Clear Search
                </Button>
              )}
              <Button onClick={() => setIsScannerOpen(true)} variant="outline" className="gap-2">
                <Scan className="h-4 w-4" />
                Scan Barcode
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Current</TableHead>
                <TableHead>Daily Usage</TableHead>
                <TableHead>Days Left</TableHead>
                <TableHead>Min Alert</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Restock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredInventory.map((item) => {
                const forecast = getForecastData(item.id);
                const isLowStock = item.current_stock <= item.min_stock_alert;
                const daysNum = typeof forecast.daysRemaining === "number" ? forecast.daysRemaining : 999;

                return (
                  <TableRow key={item.id} id={`item-${item.id}`} className={isLowStock ? "bg-destructive/5" : ""}>
                    <TableCell className="font-medium">
                      {item.name}
                      {isLowStock && (
                        <Badge variant="destructive" className="ml-2">LOW</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className={isLowStock ? "text-destructive font-bold" : ""}>
                        {item.current_stock}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {forecast.trend === "increasing" ? (
                          <TrendingUp className="h-4 w-4 text-warning" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-success" />
                        )}
                        {forecast.dailyAverage}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={daysNum <= 7 ? "destructive" : daysNum <= 14 ? "secondary" : "outline"}
                      >
                        {forecast.daysRemaining} {typeof forecast.daysRemaining === "number" ? "d" : ""}
                      </Badge>
                    </TableCell>
                    <TableCell>{item.min_stock_alert}</TableCell>
                    <TableCell>{item.unit}</TableCell>
                    <TableCell>Rs. {item.cost_per_unit}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Amt"
                          className="w-20"
                          value={restockAmounts[item.id] || ""}
                          onChange={(e) =>
                            setRestockAmounts({
                              ...restockAmounts,
                              [item.id]: parseInt(e.target.value) || 0,
                            })
                          }
                        />
                        <Button
                          size="sm"
                          onClick={() => handleRestock(item.id, restockAmounts[item.id] || 0)}
                          disabled={!restockAmounts[item.id] || restockAmounts[item.id] <= 0}
                        >
                          Add
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
