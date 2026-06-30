import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Users,
  Clock,
  Package,
  Star,
  Target,
  Percent,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

export function KPIDashboard() {
  const { data: kpis, isLoading } = useQuery({
    queryKey: ["kpi-dashboard"],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      const sixtyDaysAgo = new Date();
      sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

      // Current period orders
      const { data: currentOrders } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .gte("created_at", thirtyDaysAgo.toISOString())
        .eq("status", "completed");

      // Previous period orders
      const { data: previousOrders } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .gte("created_at", sixtyDaysAgo.toISOString())
        .lt("created_at", thirtyDaysAgo.toISOString())
        .eq("status", "completed");

      // Calculate metrics
      const currentRevenue = currentOrders?.reduce((sum, o) => sum + o.total_amount, 0) || 0;
      const previousRevenue = previousOrders?.reduce((sum, o) => sum + o.total_amount, 0) || 0;
      const revenueGrowth = previousRevenue > 0 ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : 0;

      const currentOrderCount = currentOrders?.length || 0;
      const previousOrderCount = previousOrders?.length || 0;
      const orderGrowth = previousOrderCount > 0 ? ((currentOrderCount - previousOrderCount) / previousOrderCount) * 100 : 0;

      const avgOrderValue = currentOrderCount > 0 ? currentRevenue / currentOrderCount : 0;
      const previousAvgOrderValue = previousOrderCount > 0 ? previousRevenue / previousOrderCount : 0;
      const aovGrowth = previousAvgOrderValue > 0 ? ((avgOrderValue - previousAvgOrderValue) / previousAvgOrderValue) * 100 : 0;

      // Unique customers
      const uniqueCustomers = new Set(currentOrders?.map(o => o.customer_id).filter(Boolean)).size;

      // Average prep time
      const ordersWithTime = currentOrders?.filter(o => o.kds_started_at && o.completed_at) || [];
      const avgPrepTime = ordersWithTime.length > 0
        ? ordersWithTime.reduce((sum, o) => {
            const prepTime = (new Date(o.completed_at!).getTime() - new Date(o.kds_started_at!).getTime()) / 1000 / 60;
            return sum + prepTime;
          }, 0) / ordersWithTime.length
        : 0;

      // Top selling items
      const itemSales: { [key: string]: { name: string; count: number; revenue: number } } = {};
      currentOrders?.forEach(order => {
        order.order_items?.forEach((item: any) => {
          const id = item.menu_item_id || item.combo_id;
          if (!itemSales[id]) {
            itemSales[id] = { name: item.menu_item_id ? "Menu Item" : "Combo", count: 0, revenue: 0 };
          }
          itemSales[id].count += item.quantity;
          itemSales[id].revenue += item.subtotal;
        });
      });

      const topItems = Object.values(itemSales)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      // Customer feedback
      const { data: feedback } = await supabase
        .from("customer_feedback")
        .select("rating")
        .gte("created_at", thirtyDaysAgo.toISOString());

      const avgRating = feedback && feedback.length > 0
        ? feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length
        : 0;

      // Low stock items
      const { data: allInventory } = await supabase
        .from("inventory_components")
        .select("*");

      const lowStock = allInventory?.filter(
        (item) => item.current_stock <= item.min_stock_alert
      ) || [];

      return {
        revenue: {
          current: currentRevenue,
          growth: revenueGrowth,
        },
        orders: {
          current: currentOrderCount,
          growth: orderGrowth,
        },
        avgOrderValue: {
          current: avgOrderValue,
          growth: aovGrowth,
        },
        customers: uniqueCustomers,
        avgPrepTime,
        avgRating,
        topItems,
        lowStockCount: lowStock.length,
      };
    },
  });

  if (isLoading) return <div>Loading KPIs...</div>;

  const KPICard = ({ title, value, growth, icon: Icon, format = "currency" }: any) => (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">
          {format === "currency" ? `Rs. ${value.toFixed(2)}` : format === "number" ? value : value}
        </div>
        {growth !== undefined && (
          <div className="flex items-center gap-2 mt-1">
            {growth >= 0 ? (
              <TrendingUp className="h-3 w-3 text-green-500" />
            ) : (
              <TrendingDown className="h-3 w-3 text-red-500" />
            )}
            <span className={`text-xs ${growth >= 0 ? "text-green-500" : "text-red-500"}`}>
              {growth >= 0 ? "+" : ""}{growth.toFixed(1)}% vs last period
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">Key Performance Indicators</h2>
        <p className="text-muted-foreground">Real-time business metrics and trends</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Revenue"
          value={kpis?.revenue.current}
          growth={kpis?.revenue.growth}
          icon={DollarSign}
        />
        <KPICard
          title="Total Orders"
          value={kpis?.orders.current}
          growth={kpis?.orders.growth}
          icon={ShoppingCart}
          format="number"
        />
        <KPICard
          title="Avg Order Value"
          value={kpis?.avgOrderValue.current}
          growth={kpis?.avgOrderValue.growth}
          icon={Target}
        />
        <KPICard
          title="Unique Customers"
          value={kpis?.customers}
          icon={Users}
          format="number"
        />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Avg Prep Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{kpis?.avgPrepTime.toFixed(0)} min</div>
            <Progress value={(kpis?.avgPrepTime || 0) / 30 * 100} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">Target: &lt; 15 minutes</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5" />
              Customer Rating
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{kpis?.avgRating.toFixed(1)} / 5.0</div>
            <Progress value={(kpis?.avgRating || 0) / 5 * 100} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              {kpis?.avgRating >= 4.5 ? "Excellent" : kpis?.avgRating >= 4 ? "Good" : "Needs improvement"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Low Stock Alert
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{kpis?.lowStockCount} items</div>
            {kpis?.lowStockCount > 0 ? (
              <Badge variant="destructive" className="mt-2">Action Required</Badge>
            ) : (
              <Badge variant="default" className="mt-2">All Good</Badge>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Selling Items</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {kpis?.topItems.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Badge variant="outline">#{index + 1}</Badge>
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">{item.count} units sold</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold">Rs. {item.revenue.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground">Revenue</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
