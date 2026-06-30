import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Users, DollarSign, Clock, TrendingUp } from "lucide-react";

export function StaffPerformance() {
  const { data: performanceData, isLoading } = useQuery({
    queryKey: ["staff-performance"],
    queryFn: async () => {
      // Get orders by cashier
      const { data: orders } = await supabase
        .from("orders")
        .select(`
          cashier_id,
          total_amount,
          created_at,
          status
        `)
        .eq("status", "completed");

      // Get profiles
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, employee_id");

      // Get attendance data
      const { data: attendance } = await supabase
        .from("employee_attendance")
        .select("employee_id, total_hours")
        .not("clock_out", "is", null);

      // Calculate metrics per employee
      const employeeMetrics = new Map();

      profiles?.forEach((profile) => {
        employeeMetrics.set(profile.id, {
          name: profile.full_name,
          employeeId: profile.employee_id,
          totalSales: 0,
          orderCount: 0,
          totalHours: 0,
          avgOrderValue: 0,
          salesPerHour: 0,
        });
      });

      orders?.forEach((order: any) => {
        const metric = employeeMetrics.get(order.cashier_id);
        if (metric) {
          metric.totalSales += Number(order.total_amount);
          metric.orderCount += 1;
        }
      });

      attendance?.forEach((att: any) => {
        const metric = employeeMetrics.get(att.employee_id);
        if (metric) {
          metric.totalHours += Number(att.total_hours || 0);
        }
      });

      // Calculate derived metrics
      employeeMetrics.forEach((metric) => {
        metric.avgOrderValue = metric.orderCount > 0 ? metric.totalSales / metric.orderCount : 0;
        metric.salesPerHour = metric.totalHours > 0 ? metric.totalSales / metric.totalHours : 0;
      });

      return Array.from(employeeMetrics.values())
        .filter((m) => m.orderCount > 0)
        .sort((a, b) => b.totalSales - a.totalSales)
        .slice(0, 10);
    },
  });

  const { data: topPerformer } = useQuery({
    queryKey: ["top-performer"],
    queryFn: async () => {
      if (!performanceData || performanceData.length === 0) return null;
      return performanceData[0];
    },
    enabled: !!performanceData,
  });

  if (isLoading) {
    return <div>Loading performance data...</div>;
  }

  return (
    <div className="space-y-6">
      {topPerformer && (
        <Card className="bg-gradient-to-br from-chart-1 to-chart-1/80">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm font-medium text-white/80">Top Performer</div>
                <div className="text-2xl font-bold text-white mt-1">{topPerformer.name}</div>
                <div className="text-white/90 mt-1">
                  Rs. {topPerformer.totalSales.toLocaleString()} in sales
                </div>
              </div>
              <TrendingUp className="h-12 w-12 text-white/80" />
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {performanceData?.reduce((sum, emp) => sum + emp.orderCount, 0) || 0}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              Rs. {(performanceData?.reduce((sum, emp) => sum + emp.totalSales, 0) || 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium">Total Hours Worked</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {(performanceData?.reduce((sum, emp) => sum + emp.totalHours, 0) || 0).toFixed(0)}h
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales by Employee</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="totalSales" fill="hsl(var(--chart-1))" name="Total Sales (Rs.)" />
              <Bar dataKey="orderCount" fill="hsl(var(--chart-2))" name="Order Count" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Employee Performance Details</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {performanceData?.map((emp, index) => (
              <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <div className="font-semibold">{emp.name}</div>
                    <div className="text-sm text-muted-foreground">ID: {emp.employeeId}</div>
                  </div>
                </div>
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <div className="text-sm text-muted-foreground">Sales</div>
                    <div className="font-bold">Rs. {emp.totalSales.toLocaleString()}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Orders</div>
                    <div className="font-bold">{emp.orderCount}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Avg Order</div>
                    <div className="font-bold">Rs. {emp.avgOrderValue.toFixed(0)}</div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Sales/Hour</div>
                    <div className="font-bold">Rs. {emp.salesPerHour.toFixed(0)}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
