import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Receipt, Download, TrendingUp, Calendar } from "lucide-react";
import { useState } from "react";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function TaxReports() {
  const [selectedPeriod, setSelectedPeriod] = useState("current");
  
  const getDateRange = () => {
    const now = new Date();
    switch (selectedPeriod) {
      case "current":
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case "last":
        return { start: startOfMonth(subMonths(now, 1)), end: endOfMonth(subMonths(now, 1)) };
      case "quarter":
        return { start: startOfMonth(subMonths(now, 3)), end: endOfMonth(now) };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  };

  const { data: taxData, isLoading } = useQuery({
    queryKey: ["tax-reports", selectedPeriod],
    queryFn: async () => {
      const { start, end } = getDateRange();
      
      // Get completed orders with tax
      const { data: orders, error } = await supabase
        .from("orders")
        .select("*, branches(*)")
        .eq("status", "completed")
        .gte("completed_at", start.toISOString())
        .lte("completed_at", end.toISOString());

      if (error) throw error;

      // Calculate tax breakdown
      const taxBreakdown: { [key: string]: { sales: number; tax: number; count: number } } = {};
      let totalSales = 0;
      let totalTax = 0;
      let totalOrders = 0;

      orders?.forEach((order) => {
        const date = format(new Date(order.completed_at || ""), "yyyy-MM-dd");
        if (!taxBreakdown[date]) {
          taxBreakdown[date] = { sales: 0, tax: 0, count: 0 };
        }
        taxBreakdown[date].sales += order.total_amount - order.tax_amount;
        taxBreakdown[date].tax += order.tax_amount;
        taxBreakdown[date].count += 1;
        totalSales += order.total_amount - order.tax_amount;
        totalTax += order.tax_amount;
        totalOrders += 1;
      });

      return {
        breakdown: Object.entries(taxBreakdown).map(([date, data]) => ({
          date,
          ...data,
        })),
        totalSales,
        totalTax,
        totalOrders,
        avgTaxRate: totalSales > 0 ? (totalTax / totalSales) * 100 : 0,
      };
    },
  });

  const exportToCSV = () => {
    if (!taxData) return;
    
    const csv = [
      ["Date", "Sales (Ex. Tax)", "Tax Collected", "Orders", "Tax Rate"],
      ...taxData.breakdown.map((row) => [
        row.date,
        row.sales.toFixed(2),
        row.tax.toFixed(2),
        row.count,
        ((row.tax / row.sales) * 100).toFixed(2) + "%",
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `tax-report-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  if (isLoading) {
    return <div>Loading tax reports...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Tax Reports</h2>
          <p className="text-muted-foreground">Tax collection and compliance tracking</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="current">This Month</SelectItem>
              <SelectItem value="last">Last Month</SelectItem>
              <SelectItem value="quarter">Last 3 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportToCSV} variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales (Ex. Tax)</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rs. {taxData?.totalSales.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tax Collected</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rs. {taxData?.totalTax.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{taxData?.totalOrders}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Tax Rate</CardTitle>
            <Badge variant="outline">{taxData?.avgTaxRate.toFixed(2)}%</Badge>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">Applied on sales</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily Tax Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead className="text-right">Sales (Ex. Tax)</TableHead>
                <TableHead className="text-right">Tax Collected</TableHead>
                <TableHead className="text-right">Orders</TableHead>
                <TableHead className="text-right">Tax Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taxData?.breakdown.map((row) => (
                <TableRow key={row.date}>
                  <TableCell>{format(new Date(row.date), "MMM dd, yyyy")}</TableCell>
                  <TableCell className="text-right">Rs. {row.sales.toFixed(2)}</TableCell>
                  <TableCell className="text-right">Rs. {row.tax.toFixed(2)}</TableCell>
                  <TableCell className="text-right">{row.count}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline">
                      {((row.tax / row.sales) * 100).toFixed(2)}%
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
