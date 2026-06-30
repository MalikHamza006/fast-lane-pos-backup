import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Plus, Package, CheckCircle, XCircle, Truck } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function BulkOrderManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [notes, setNotes] = useState("");

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("branches").select("*").order("branch_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: bulkOrders = [] } = useQuery({
    queryKey: ["bulk-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bulk_orders")
        .select(`
          *,
          requesting_branch:branches!requesting_branch_id(branch_name),
          supplying_branch:branches!supplying_branch_id(branch_name)
        `)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("bulk_orders").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bulk-orders"] });
      toast({ title: "Order status updated" });
    },
  });

  const getStatusColor = (status: string) => {
    const colors = {
      pending: "bg-yellow-500",
      approved: "bg-blue-500",
      in_transit: "bg-purple-500",
      delivered: "bg-green-500",
      cancelled: "bg-red-500",
    };
    return colors[status as keyof typeof colors] || "bg-gray-500";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved": return <CheckCircle className="h-4 w-4" />;
      case "in_transit": return <Truck className="h-4 w-4" />;
      case "cancelled": return <XCircle className="h-4 w-4" />;
      default: return <Package className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Bulk Order Management</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Create Bulk Order
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Bulk Order</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Supplying Branch</Label>
                <Select value={selectedBranch} onValueChange={setSelectedBranch}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select branch" />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any special instructions..."
                />
              </div>
              <Button className="w-full">Create Order</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {bulkOrders.map((order: any) => (
          <Card key={order.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Order #{order.order_number}</CardTitle>
                <Badge className={getStatusColor(order.status)}>
                  <span className="flex items-center gap-1">
                    {getStatusIcon(order.status)}
                    {order.status}
                  </span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 mb-4">
                <div>
                  <p className="text-sm text-muted-foreground">Requesting Branch</p>
                  <p className="font-medium">{order.requesting_branch?.branch_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Supplying Branch</p>
                  <p className="font-medium">{order.supplying_branch?.branch_name || "Not assigned"}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Total Amount</p>
                  <p className="font-medium">Rs. {Number(order.total_amount).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Requested Date</p>
                  <p className="font-medium">{new Date(order.requested_date).toLocaleDateString()}</p>
                </div>
              </div>
              {order.notes && (
                <div className="mb-4">
                  <p className="text-sm text-muted-foreground">Notes</p>
                  <p className="text-sm">{order.notes}</p>
                </div>
              )}
              <div className="flex gap-2">
                {order.status === "pending" && (
                  <>
                    <Button size="sm" onClick={() => updateStatus.mutate({ id: order.id, status: "approved" })}>
                      Approve
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => updateStatus.mutate({ id: order.id, status: "cancelled" })}>
                      Cancel
                    </Button>
                  </>
                )}
                {order.status === "approved" && (
                  <Button size="sm" onClick={() => updateStatus.mutate({ id: order.id, status: "in_transit" })}>
                    Mark In Transit
                  </Button>
                )}
                {order.status === "in_transit" && (
                  <Button size="sm" onClick={() => updateStatus.mutate({ id: order.id, status: "delivered" })}>
                    Mark Delivered
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
