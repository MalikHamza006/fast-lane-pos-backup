import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { DollarSign, Plus, Check } from "lucide-react";

export function CurrencySettings() {
  const queryClient = useQueryClient();
  const [isAddingCurrency, setIsAddingCurrency] = useState(false);
  const [branchId, setBranchId] = useState("");
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [currencySymbol, setCurrencySymbol] = useState("$");
  const [exchangeRate, setExchangeRate] = useState("1.0");

  const { data: currencies = [] } = useQuery({
    queryKey: ["currency-settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("currency_settings")
        .select(`
          *,
          branches (branch_name)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const { data: branches = [] } = useQuery({
    queryKey: ["branches-for-currency"],
    queryFn: async () => {
      const { data, error } = await supabase.from("branches").select("*").eq("active", true);
      if (error) throw error;
      return data;
    },
  });

  const addCurrencyMutation = useMutation({
    mutationFn: async () => {
      if (!currencyCode || !currencySymbol || !exchangeRate) {
        throw new Error("All fields are required");
      }

      const { error } = await supabase.from("currency_settings").insert({
        branch_id: branchId || null,
        currency_code: currencyCode,
        currency_symbol: currencySymbol,
        exchange_rate: parseFloat(exchangeRate),
        is_default: false,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Currency added");
      queryClient.invalidateQueries({ queryKey: ["currency-settings"] });
      setIsAddingCurrency(false);
      setBranchId("");
      setCurrencyCode("USD");
      setCurrencySymbol("$");
      setExchangeRate("1.0");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to add currency");
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      // First, remove default from all
      await supabase.from("currency_settings").update({ is_default: false }).neq("id", "");

      // Then set new default
      const { error } = await supabase
        .from("currency_settings")
        .update({ is_default: true })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Default currency updated");
      queryClient.invalidateQueries({ queryKey: ["currency-settings"] });
    },
  });

  const currencyOptions = [
    { code: "PKR", symbol: "Rs.", name: "Pakistani Rupee" },
    { code: "USD", symbol: "$", name: "US Dollar" },
    { code: "EUR", symbol: "€", name: "Euro" },
    { code: "GBP", symbol: "£", name: "British Pound" },
    { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
    { code: "SAR", symbol: "﷼", name: "Saudi Riyal" },
    { code: "INR", symbol: "₹", name: "Indian Rupee" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="h-6 w-6" />
            Multi-Currency Settings
          </h2>
          <p className="text-muted-foreground">Manage currencies for international branches</p>
        </div>
        <Dialog open={isAddingCurrency} onOpenChange={setIsAddingCurrency}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Currency
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Currency</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Branch (Optional)</Label>
                <Select value={branchId} onValueChange={setBranchId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Global (All branches)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Global (All branches)</SelectItem>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Currency</Label>
                <Select
                  value={currencyCode}
                  onValueChange={(value) => {
                    setCurrencyCode(value);
                    const currency = currencyOptions.find((c) => c.code === value);
                    if (currency) setCurrencySymbol(currency.symbol);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {currencyOptions.map((currency) => (
                      <SelectItem key={currency.code} value={currency.code}>
                        {currency.code} - {currency.name} ({currency.symbol})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Exchange Rate (to PKR)</Label>
                <Input
                  type="number"
                  step="0.0001"
                  placeholder="e.g., 278.50"
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  1 {currencyCode} = {exchangeRate} PKR
                </p>
              </div>

              <Button
                onClick={() => addCurrencyMutation.mutate()}
                disabled={!currencyCode || !exchangeRate || addCurrencyMutation.isPending}
                className="w-full"
              >
                Add Currency
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Currencies</CardTitle>
          <CardDescription>Currencies available across your branches</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Currency</TableHead>
                <TableHead>Symbol</TableHead>
                <TableHead>Branch</TableHead>
                <TableHead>Exchange Rate</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currencies.map((currency: any) => (
                <TableRow key={currency.id}>
                  <TableCell className="font-medium">{currency.currency_code}</TableCell>
                  <TableCell className="text-lg">{currency.currency_symbol}</TableCell>
                  <TableCell>
                    {currency.branches?.branch_name || (
                      <Badge variant="outline">Global</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    1 {currency.currency_code} = {currency.exchange_rate} PKR
                  </TableCell>
                  <TableCell>
                    {currency.is_default ? (
                      <Badge className="bg-success">
                        <Check className="h-3 w-3 mr-1" />
                        Default
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Active</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {!currency.is_default && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDefaultMutation.mutate(currency.id)}
                      >
                        Set Default
                      </Button>
                    )}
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
