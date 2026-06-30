import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users, Clock, DollarSign, TrendingUp, Award } from "lucide-react";
import { differenceInMinutes, format, startOfMonth, endOfMonth } from "date-fns";

export function EmployeeAnalytics() {
  const currentMonth = new Date();
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);

  const { data: employeeStats = [] } = useQuery({
    queryKey: ["employee-analytics", monthStart, monthEnd],
    queryFn: async () => {
      // Get all shifts for current month
      const { data: shifts, error: shiftsError } = await supabase
        .from("employee_shifts")
        .select(`
          *,
          profiles (id, full_name, employee_id)
        `)
        .gte("clock_in", monthStart.toISOString())
        .lte("clock_in", monthEnd.toISOString());

      if (shiftsError) throw shiftsError;

      // Get orders for current month with cashier info
      const { data: orders, error: ordersError } = await supabase
        .from("orders")
        .select("*")
        .gte("created_at", monthStart.toISOString())
        .lte("created_at", monthEnd.toISOString())
        .eq("status", "completed");

      if (ordersError) throw ordersError;

      // Group by employee
      const employeeMap = new Map();

      shifts?.forEach((shift: any) => {
        const employeeId = shift.profiles?.id;
        if (!employeeId) return;

        if (!employeeMap.has(employeeId)) {
          employeeMap.set(employeeId, {
            id: employeeId,
            name: shift.profiles.full_name,
            employeeId: shift.profiles.employee_id,
            totalShifts: 0,
            totalHours: 0,
            totalSales: 0,
            orderCount: 0,
          });
        }

        const employee = employeeMap.get(employeeId);
        employee.totalShifts += 1;

        if (shift.clock_out) {
          const minutes = differenceInMinutes(
            new Date(shift.clock_out),
            new Date(shift.clock_in)
          ) - (shift.break_minutes || 0);
          employee.totalHours += minutes / 60;
        }
      });

      // Add sales data
      orders?.forEach((order: any) => {
        if (employeeMap.has(order.cashier_id)) {
          const employee = employeeMap.get(order.cashier_id);
          employee.totalSales += Number(order.total_amount);
          employee.orderCount += 1;
        }
      });

      return Array.from(employeeMap.values())
        .map((emp: any) => ({
          ...emp,
          avgOrderValue: emp.orderCount > 0 ? emp.totalSales / emp.orderCount : 0,
          salesPerHour: emp.totalHours > 0 ? emp.totalSales / emp.totalHours : 0,
        }))
        .sort((a, b) => b.totalSales - a.totalSales);
    },
  });

  const topPerformer = employeeStats[0];
  const totalSales = employeeStats.reduce((sum, emp) => sum + emp.totalSales, 0);
  const totalHours = employeeStats.reduce((sum, emp) => sum + emp.totalHours, 0);

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Users className="h-5 w-5 text-primary" />
              <div className="text-2xl font-bold">{employeeStats.length}</div>
            </div>
            <div className="text-sm text-muted-foreground">Active Employees</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-success/10 to-success/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <DollarSign className="h-5 w-5 text-success" />
              <div className="text-2xl font-bold">Rs. {totalSales.toFixed(0)}</div>
            </div>
            <div className="text-sm text-muted-foreground">Total Sales MTD</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-accent/10 to-accent/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="h-5 w-5 text-accent" />
              <div className="text-2xl font-bold">{totalHours.toFixed(0)}h</div>
            </div>
            <div className="text-sm text-muted-foreground">Total Hours MTD</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-secondary/10 to-secondary/5">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 mb-2">
              <Award className="h-5 w-5 text-secondary" />
              <div className="text-lg font-bold truncate">{topPerformer?.name || "N/A"}</div>
            </div>
            <div className="text-sm text-muted-foreground">Top Performer</div>
          </CardContent>
        </Card>
      </div>

      {/* Employee Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Employee Performance - {format(currentMonth, "MMMM yyyy")}
          </CardTitle>
          <CardDescription>
            Shift hours, sales metrics, and productivity analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>ID</TableHead>
                <TableHead>Shifts</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead>Orders</TableHead>
                <TableHead>Total Sales</TableHead>
                <TableHead>Avg Order</TableHead>
                <TableHead>Sales/Hour</TableHead>
                <TableHead>Performance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employeeStats.map((employee, index) => {
                const performanceScore = employee.salesPerHour;
                const avgPerformance = totalSales / totalHours;
                const isTopPerformer = index === 0;
                const isAboveAverage = performanceScore > avgPerformance;

                return (
                  <TableRow key={employee.id} className={isTopPerformer ? "bg-success/5" : ""}>
                    <TableCell className="font-medium">
                      {employee.name}
                      {isTopPerformer && (
                        <Award className="inline-block ml-2 h-4 w-4 text-secondary" />
                      )}
                    </TableCell>
                    <TableCell>{employee.employeeId}</TableCell>
                    <TableCell>{employee.totalShifts}</TableCell>
                    <TableCell>{employee.totalHours.toFixed(1)}h</TableCell>
                    <TableCell>{employee.orderCount}</TableCell>
                    <TableCell className="font-semibold">
                      Rs. {employee.totalSales.toFixed(0)}
                    </TableCell>
                    <TableCell>Rs. {employee.avgOrderValue.toFixed(0)}</TableCell>
                    <TableCell>Rs. {employee.salesPerHour.toFixed(0)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={isTopPerformer ? "default" : isAboveAverage ? "secondary" : "outline"}
                        className={
                          isTopPerformer
                            ? "bg-success"
                            : isAboveAverage
                            ? "bg-accent"
                            : ""
                        }
                      >
                        {isTopPerformer
                          ? "Excellent"
                          : isAboveAverage
                          ? "Good"
                          : "Average"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {employeeStats.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No employee data available for this period
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
