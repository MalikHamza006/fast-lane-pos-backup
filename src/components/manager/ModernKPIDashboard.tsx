import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  TrendingUp, TrendingDown, DollarSign, ShoppingCart, 
  Users, Star, Package, Clock, ArrowUpRight, ArrowDownRight
} from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";

export function ModernKPIDashboard() {
  const { data: ordersData } = useQuery({
    queryKey: ["kpi-orders"],
    queryFn: async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .gte("created_at", thirtyDaysAgo.toISOString())
        .eq("status", "completed");

      if (error) throw error;

      const totalRevenue = data?.reduce((sum, order) => sum + order.total_amount, 0) || 0;
      const totalOrders = data?.length || 0;
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      // Daily revenue for chart
      const dailyRevenue = data?.reduce((acc: any, order) => {
        const date = new Date(order.created_at).toLocaleDateString();
        acc[date] = (acc[date] || 0) + order.total_amount;
        return acc;
      }, {});

      const revenueChartData = Object.entries(dailyRevenue || {}).map(([date, revenue]) => ({
        date: date.slice(0, 5),
        revenue
      })).slice(-7);

      return { totalRevenue, totalOrders, avgOrderValue, revenueChartData };
    },
  });

  const { data: inventoryData } = useQuery({
    queryKey: ["kpi-inventory"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_components")
        .select("*");

      if (error) throw error;

      const lowStock = data?.filter(item => item.current_stock <= item.min_stock_alert).length || 0;
      const totalItems = data?.length || 0;

      return { lowStock, totalItems };
    },
  });

  const { data: feedbackData } = useQuery({
    queryKey: ["kpi-feedback"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("customer_feedback")
        .select("rating")
        .gte("created_at", new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

      if (error) throw error;

      const avgRating = data?.length > 0
        ? data.reduce((sum, f) => sum + f.rating, 0) / data.length
        : 0;

      return { avgRating, totalFeedback: data?.length || 0 };
    },
  });

  const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))'];

  const statCards = [
    {
      title: "Total Revenue",
      value: `$${(ordersData?.totalRevenue || 0).toFixed(2)}`,
      change: "+12.5%",
      trend: "up",
      icon: DollarSign,
      gradient: "from-chart-1 to-chart-1/80"
    },
    {
      title: "Total Orders",
      value: ordersData?.totalOrders || 0,
      change: "+8.2%",
      trend: "up",
      icon: ShoppingCart,
      gradient: "from-chart-2 to-chart-2/80"
    },
    {
      title: "Avg Order Value",
      value: `$${(ordersData?.avgOrderValue || 0).toFixed(2)}`,
      change: "+3.1%",
      trend: "up",
      icon: TrendingUp,
      gradient: "from-chart-3 to-chart-3/80"
    },
    {
      title: "Customer Rating",
      value: (feedbackData?.avgRating || 0).toFixed(1),
      change: "-0.3",
      trend: "down",
      icon: Star,
      gradient: "from-chart-4 to-chart-4/80"
    },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          const isPositive = stat.trend === "up";
          const TrendIcon = isPositive ? ArrowUpRight : ArrowDownRight;
          
          return (
            <Card key={index} className="relative overflow-hidden group hover:shadow-lg transition-all duration-300 border-2">
              <div className={`absolute inset-0 bg-gradient-to-br ${stat.gradient} opacity-5 group-hover:opacity-10 transition-opacity`} />
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <div className={`p-2 rounded-xl bg-gradient-to-br ${stat.gradient}`}>
                  <Icon className="h-4 w-4 text-white" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <div className="text-3xl font-bold">{stat.value}</div>
                  <div className={`flex items-center text-sm font-medium ${isPositive ? 'text-success' : 'text-destructive'}`}>
                    <TrendIcon className="h-4 w-4 mr-1" />
                    {stat.change}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue Trend */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-chart-1" />
              Revenue Trend (Last 7 Days)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={ordersData?.revenueChartData || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }} 
                />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="hsl(var(--chart-1))" 
                  strokeWidth={3}
                  dot={{ fill: 'hsl(var(--chart-1))', r: 6 }}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Inventory Status */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5 text-chart-2" />
              Inventory Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-br from-chart-2/10 to-chart-2/5">
                <div>
                  <p className="text-sm text-muted-foreground">Total Items</p>
                  <p className="text-3xl font-bold">{inventoryData?.totalItems || 0}</p>
                </div>
                <Package className="h-12 w-12 text-chart-2 opacity-20" />
              </div>
              <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-br from-destructive/10 to-destructive/5">
                <div>
                  <p className="text-sm text-muted-foreground">Low Stock Items</p>
                  <p className="text-3xl font-bold text-destructive">{inventoryData?.lowStock || 0}</p>
                </div>
                <Clock className="h-12 w-12 text-destructive opacity-20" />
              </div>
              <div className="p-4 rounded-xl bg-gradient-to-br from-chart-3/10 to-chart-3/5">
                <p className="text-sm text-muted-foreground mb-2">Stock Health</p>
                <div className="w-full bg-muted rounded-full h-3 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-chart-2 to-chart-3 rounded-full transition-all duration-500"
                    style={{ 
                      width: `${((inventoryData?.totalItems || 0) - (inventoryData?.lowStock || 0)) / (inventoryData?.totalItems || 1) * 100}%` 
                    }}
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Stats */}
      <Card className="border-2">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-chart-4" />
            Performance Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br from-chart-1/10 to-chart-1/5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-gradient-to-br from-chart-1 to-chart-1/80">
                  <ShoppingCart className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium text-muted-foreground">Orders Today</span>
              </div>
              <p className="text-2xl font-bold">24</p>
            </div>
            <div className="flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br from-chart-2/10 to-chart-2/5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-gradient-to-br from-chart-2 to-chart-2/80">
                  <Users className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium text-muted-foreground">Active Customers</span>
              </div>
              <p className="text-2xl font-bold">156</p>
            </div>
            <div className="flex flex-col gap-2 p-4 rounded-xl bg-gradient-to-br from-chart-3/10 to-chart-3/5">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-gradient-to-br from-chart-3 to-chart-3/80">
                  <Clock className="h-4 w-4 text-white" />
                </div>
                <span className="text-sm font-medium text-muted-foreground">Avg Prep Time</span>
              </div>
              <p className="text-2xl font-bold">8m 32s</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
