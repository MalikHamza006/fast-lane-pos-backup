import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { TrendingUp, DollarSign, Package, Users, Calendar } from "lucide-react";
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";

export function AdvancedReports() {
  const [selectedBranch, setSelectedBranch] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("30");

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("branches").select("*");
      if (error) throw error;
      return data;
    },
  });

  const { data: financialTransactions = [] } = useQuery({
    queryKey: ["financial-transactions", selectedBranch, dateRange],
    queryFn: async () => {
      let query = supabase
        .from("financial_transactions")
        .select("*")
        .gte("transaction_date", new Date(Date.now() - Number(dateRange) * 24 * 60 * 60 * 1000).toISOString());
      
      if (selectedBranch !== "all") {
        query = query.eq("branch_id", selectedBranch);
      }
      
      const { data, error } = await query.order("transaction_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: itemSales = [] } = useQuery({
    queryKey: ["item-sales", selectedBranch],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_item_sales_report" as any);
      if (error) throw error;
      return data;
    },
  });

  // Calculate summary metrics
  const totalRevenue = financialTransactions
    .filter(t => t.transaction_type === "sale")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const totalExpenses = financialTransactions
    .filter(t => t.transaction_type === "expense")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const netProfit = totalRevenue - totalExpenses;

  // Group by transaction type for pie chart
  const transactionsByType = financialTransactions.reduce((acc: any, t) => {
    acc[t.transaction_type] = (acc[t.transaction_type] || 0) + Number(t.amount);
    return acc;
  }, {});

  const pieData = Object.entries(transactionsByType).map(([type, value]) => ({
    name: type,
    value: value as number,
  }));

  const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6', '#8b5cf6'];

  // Daily sales trend
  const dailySales = financialTransactions
    .filter(t => t.transaction_type === "sale")
    .reduce((acc: any, t) => {
      const date = new Date(t.transaction_date).toLocaleDateString();
      acc[date] = (acc[date] || 0) + Number(t.amount);
      return acc;
    }, {});

  const trendData = Object.entries(dailySales).map(([date, amount]) => ({
    date,
    amount: amount as number,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
        <h2 className="text-3xl font-bold">Advanced Reports & Analytics</h2>
        <div className="flex gap-4">
          <div className="w-48">
            <Label>Branch</Label>
            <Select value={selectedBranch} onValueChange={setSelectedBranch}>
              <SelectTrigger>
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
          </div>
          <div className="w-40">
            <Label>Date Range</Label>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
                <SelectItem value="365">Last year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rs. {totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">From sales transactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <TrendingUp className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rs. {totalExpenses.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Operational costs</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
            <Package className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">Rs. {netProfit.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Revenue - Expenses</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales-trend">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="sales-trend">Sales Trend</TabsTrigger>
          <TabsTrigger value="transaction-types">Transaction Types</TabsTrigger>
          <TabsTrigger value="item-performance">Item Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="sales-trend">
          <Card>
            <CardHeader>
              <CardTitle>Daily Sales Trend</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={2} name="Sales (Rs.)" />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transaction-types">
          <Card>
            <CardHeader>
              <CardTitle>Transaction Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: Rs. ${entry.value.toLocaleString()}`}
                    outerRadius={120}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="item-performance">
          <Card>
            <CardHeader>
              <CardTitle>Top Selling Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {itemSales.slice(0, 10).map((item: any, index: number) => (
                  <div key={index} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">{item.item_name}</p>
                      <p className="text-sm text-muted-foreground">
                        {item.times_ordered} orders • {item.total_quantity} units
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold">Rs. {Number(item.total_revenue).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {financialTransactions.slice(0, 10).map((transaction) => (
              <div key={transaction.id} className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">{transaction.description}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(transaction.transaction_date).toLocaleString()} • {transaction.category}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${transaction.transaction_type === 'sale' ? 'text-green-600' : 'text-red-600'}`}>
                    {transaction.transaction_type === 'sale' ? '+' : '-'} Rs. {Number(transaction.amount).toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground">{transaction.payment_method}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
