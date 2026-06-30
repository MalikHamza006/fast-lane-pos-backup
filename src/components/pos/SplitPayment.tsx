import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, X, DollarSign } from "lucide-react";

interface PaymentSplit {
  id: string;
  method: "cash" | "easypaisa" | "card";
  amount: number;
}

interface SplitPaymentProps {
  totalAmount: number;
  onConfirm: (splits: PaymentSplit[]) => void;
  onCancel: () => void;
}

export function SplitPayment({ totalAmount, onConfirm, onCancel }: SplitPaymentProps) {
  const [splits, setSplits] = useState<PaymentSplit[]>([
    { id: "1", method: "cash", amount: 0 },
  ]);

  const totalPaid = splits.reduce((sum, split) => sum + split.amount, 0);
  const remaining = totalAmount - totalPaid;

  const addSplit = () => {
    setSplits([
      ...splits,
      { id: Date.now().toString(), method: "cash", amount: 0 },
    ]);
  };

  const removeSplit = (id: string) => {
    if (splits.length > 1) {
      setSplits(splits.filter((s) => s.id !== id));
    }
  };

  const updateSplit = (id: string, field: "method" | "amount", value: any) => {
    setSplits(
      splits.map((s) =>
        s.id === id ? { ...s, [field]: field === "amount" ? Number(value) : value } : s
      )
    );
  };

  const handleConfirm = () => {
    if (remaining === 0) {
      onConfirm(splits.filter((s) => s.amount > 0));
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Split Payment</h3>
        <Button variant="outline" size="sm" onClick={addSplit}>
          <Plus className="h-4 w-4 mr-2" />
          Add Payment
        </Button>
      </div>

      <div className="space-y-3">
        {splits.map((split, index) => (
          <Card key={split.id}>
            <CardContent className="p-4">
              <div className="flex items-end gap-3">
                <div className="flex-1 grid grid-cols-2 gap-3">
                  <div>
                    <Label>Payment Method</Label>
                    <Select
                      value={split.method}
                      onValueChange={(value) => updateSplit(split.id, "method", value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="easypaisa">Easypaisa</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Amount (Rs.)</Label>
                    <Input
                      type="number"
                      min="0"
                      max={totalAmount}
                      value={split.amount || ""}
                      onChange={(e) => updateSplit(split.id, "amount", e.target.value)}
                      placeholder="0"
                    />
                  </div>
                </div>
                {splits.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeSplit(split.id)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="bg-muted">
        <CardContent className="p-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Total Amount:</span>
              <span className="font-medium">Rs. {totalAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Total Paid:</span>
              <span className="font-medium">Rs. {totalPaid.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t">
              <span className="font-semibold">Remaining:</span>
              <Badge variant={remaining === 0 ? "default" : "destructive"}>
                Rs. {remaining.toFixed(2)}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-2">
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={remaining !== 0}
          className="flex-1"
        >
          <DollarSign className="h-4 w-4 mr-2" />
          Confirm Payment
        </Button>
      </div>
    </div>
  );
}
