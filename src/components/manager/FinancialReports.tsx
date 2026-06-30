import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingCart,
  Users,
  CreditCard,
  Download,
  Calendar,
} from "lucide-react";
import { format, subDays, startOfDay, endOfDay } from "date-fns";
import { Badge } from "@/components/ui/badge";

export function FinancialReports() {
  const [dateRange, setDateRange] = useState("7");
  const [selectedBranch, setSelectedBranch] = useState<string>("all");

  const startDate = startOfDay(subDays(new Date(), parseInt(dateRange)));
  const endDate = endOfDay(new Date());

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("*")
        .eq("active", true);
      if (error) throw error;
      return data;
    },
  });

  const { data: financialSummary } = useQuery({
    queryKey: ["financial-summary", startDate, endDate, selectedBranch],
    queryFn: async () => {
      let query = supabase
        .from("orders")
        .select("total_amount, tax_amount, discount_amount, created_at, payment_method:payments(payment_method)")
        .eq("status", "completed")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      if (selectedBranch !== "all") {
        query = query.eq("branch_id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) throw error;

      const totalRevenue = data.reduce((sum, order) => sum + Number(order.total_amount), 0);
      const totalTax = data.reduce((sum, order) => sum + Number(order.tax_amount), 0);
      const totalDiscount = data.reduce((sum, order) => sum + Number(order.discount_amount || 0), 0);
      const totalOrders = data.length;

      return {
        totalRevenue,
        totalTax,
        totalDiscount,
        totalOrders,
        netRevenue: totalRevenue - totalTax,
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      };
    },
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ["financial-transactions", startDate, endDate, selectedBranch],
    queryFn: async () => {
      let query = supabase
        .from("financial_transactions")
        .select("*, branches(branch_name)")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString())
        .order("created_at", { ascending: false });

      if (selectedBranch !== "all") {
        query = query.eq("branch_id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const { data: paymentBreakdown } = useQuery({
    queryKey: ["payment-breakdown", startDate, endDate, selectedBranch],
    queryFn: async () => {
      let query = supabase
        .from("payments")
        .select("payment_method, amount, orders!inner(created_at, branch_id)")
        .eq("status", "completed")
        .gte("orders.created_at", startDate.toISOString())
        .lte("orders.created_at", endDate.toISOString());

      if (selectedBranch !== "all") {
        query = query.eq("orders.branch_id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) throw error;

      const breakdown = data.reduce((acc: any, payment: any) => {
        const method = payment.payment_method;
        if (!acc[method]) {
          acc[method] = { count: 0, total: 0 };
        }
        acc[method].count++;
        acc[method].total += Number(payment.amount);
        return acc;
      }, {});

      return breakdown;
    },
  });

  const { data: expensesSummary } = useQuery({
    queryKey: ["expenses-summary", startDate, endDate, selectedBranch],
    queryFn: async () => {
      let query = supabase
        .from("financial_transactions")
        .select("amount, category")
        .eq("transaction_type", "expense")
        .gte("created_at", startDate.toISOString())
        .lte("created_at", endDate.toISOString());

      if (selectedBranch !== "all") {
        query = query.eq("branch_id", selectedBranch);
      }

      const { data, error } = await query;
      if (error) throw error;

      const totalExpenses = data.reduce((sum, txn) => sum + Number(txn.amount), 0);
      const byCategory = data.reduce((acc: any, txn) => {
        const cat = txn.category || "Other";
        acc[cat] = (acc[cat] || 0) + Number(txn.amount);
        return acc;
      }, {});

      return { totalExpenses, byCategory };
    },
  });

  const exportToCSV = () => {
    const csv = [
      ["Date", "Type", "Category", "Amount", "Description", "Branch"],
      ...transactions.map((t) => [
        format(new Date(t.created_at), "yyyy-MM-dd HH:mm"),
        t.transaction_type,
        t.category || "",
        t.amount,
        t.description || "",
        t.branches?.branch_name || "",
      ]),
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `financial-report-${format(new Date(), "yyyy-MM-dd")}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Financial Reports</h2>
          <p className="text-muted-foreground">Comprehensive financial analytics and insights</p>
        </div>
        <div className="flex gap-3">
          <Select value={selectedBranch} onValueChange={setSelectedBranch}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Branches</SelectItem>
              {branches.map((branch) => (
                <SelectItem key={branch.id} value={branch.id}>
                  {branch.branch_name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={dateRange} onValueChange={setDateRange}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Last 24 Hours</SelectItem>
              <SelectItem value="7">Last 7 Days</SelectItem>
              <SelectItem value="30">Last 30 Days</SelectItem>
              <SelectItem value="90">Last 90 Days</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={exportToCSV} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Export
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              Rs. {financialSummary?.totalRevenue.toLocaleString() || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Net: Rs. {financialSummary?.netRevenue.toLocaleString() || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{financialSummary?.totalOrders || 0}</div>
            <p className="text-xs text-muted-foreground">
              Avg: Rs. {financialSummary?.averageOrderValue.toFixed(2) || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Discounts</CardTitle>
            <TrendingDown className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              Rs. {financialSummary?.totalDiscount.toLocaleString() || 0}
            </div>
            <p className="text-xs text-muted-foreground">Promotional savings</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              Rs. {expensesSummary?.totalExpenses.toLocaleString() || 0}
            </div>
            <p className="text-xs text-muted-foreground">Operating costs</p>
          </CardContent>
        </Card>
      </div>

      {/* Payment Methods Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Payment Methods Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-3">
            {paymentBreakdown &&
              Object.entries(paymentBreakdown).map(([method, data]: [string, any]) => (
                <div key={method} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="capitalize">
                      {method}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{data.count} orders</span>
                  </div>
                  <div className="text-2xl font-bold">Rs. {data.total.toLocaleString()}</div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary"
                      style={{
                        width: `${(data.total / (financialSummary?.totalRevenue || 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>

      {/* Expenses by Category */}
      {expensesSummary && Object.keys(expensesSummary.byCategory).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Expenses by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(expensesSummary.byCategory).map(([category, amount]: [string, any]) => (
                <div key={category} className="flex items-center justify-between">
                  <span className="text-sm font-medium capitalize">{category}</span>
                  <div className="flex items-center gap-3">
                    <div className="text-sm text-muted-foreground">
                      {((amount / expensesSummary.totalExpenses) * 100).toFixed(1)}%
                    </div>
                    <span className="font-bold">Rs. {amount.toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {transactions.slice(0, 10).map((txn) => (
              <div
                key={txn.id}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={txn.transaction_type === "sale" ? "default" : "destructive"}
                      className="capitalize"
                    >
                      {txn.transaction_type}
                    </Badge>
                    {txn.category && (
                      <span className="text-sm text-muted-foreground capitalize">
                        {txn.category}
                      </span>
                    )}
                  </div>
                  <p className="text-sm mt-1">{txn.description}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(txn.created_at), "MMM dd, yyyy HH:mm")}
                    {txn.branches && (
                      <>
                        <span>•</span>
                        <span>{txn.branches.branch_name}</span>
                      </>
                    )}
                  </div>
                </div>
                <div
                  className={`text-lg font-bold ${
                    txn.transaction_type === "sale" ? "text-success" : "text-destructive"
                  }`}
                >
                  {txn.transaction_type === "sale" ? "+" : "-"}Rs. {Number(txn.amount).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
