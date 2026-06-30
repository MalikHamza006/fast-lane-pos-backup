import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, TrendingUp, AlertCircle, CheckCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function KitchenAnalytics() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ["kitchen-analytics"],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: orders, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items(
            *,
            menu_items(name, prep_time_seconds)
          )
        `)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .not("kds_started_at", "is", null)
        .not("completed_at", "is", null);

      if (error) throw error;

      // Calculate prep times
      const prepTimes: { [key: string]: { times: number[]; name: string } } = {};
      let totalPrepTime = 0;
      let totalOrders = 0;

      orders.forEach((order) => {
        if (order.kds_started_at && order.completed_at) {
          const prepTime = (new Date(order.completed_at).getTime() - new Date(order.kds_started_at).getTime()) / 1000;
          totalPrepTime += prepTime;
          totalOrders++;

          order.order_items?.forEach((item: any) => {
            const menuItem = item.menu_items;
            if (menuItem) {
              if (!prepTimes[menuItem.name]) {
                prepTimes[menuItem.name] = { times: [], name: menuItem.name };
              }
              prepTimes[menuItem.name].times.push(prepTime);
            }
          });
        }
      });

      const avgPrepTime = totalOrders > 0 ? totalPrepTime / totalOrders : 0;

      // Calculate item-specific averages
      const itemStats = Object.entries(prepTimes).map(([name, data]) => ({
        name,
        avgTime: data.times.reduce((a, b) => a + b, 0) / data.times.length,
        count: data.times.length,
      }));

      // Sort by average time
      itemStats.sort((a, b) => b.avgTime - a.avgTime);

      return {
        avgPrepTime,
        totalOrders,
        slowestItems: itemStats.slice(0, 5),
        fastestItems: itemStats.slice(-5).reverse(),
      };
    },
  });

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32" />
        ))}
      </div>
    );
  }

  if (!analytics) return null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}m ${secs}s`;
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Prep Time</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatTime(analytics.avgPrepTime)}</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Orders Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.totalOrders}</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Efficiency Score</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics.avgPrepTime < 600 ? "Excellent" : analytics.avgPrepTime < 900 ? "Good" : "Needs Work"}
            </div>
            <p className="text-xs text-muted-foreground">Based on prep times</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Bottlenecks</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.slowestItems.length}</div>
            <p className="text-xs text-muted-foreground">Items need optimization</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Slowest Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.slowestItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="destructive">{idx + 1}</Badge>
                    <span className="text-sm font-medium">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold">{formatTime(item.avgTime)}</div>
                    <div className="text-xs text-muted-foreground">{item.count} orders</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fastest Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analytics.fastestItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{idx + 1}</Badge>
                    <span className="text-sm font-medium">{item.name}</span>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-green-600">{formatTime(item.avgTime)}</div>
                    <div className="text-xs text-muted-foreground">{item.count} orders</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
