import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Percent, DollarSign, Tag } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

export function PromotionManagement() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<any>(null);

  const { data: promotions = [] } = useQuery({
    queryKey: ["promotions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotions")
        .select("*, branches(branch_name)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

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

  const createMutation = useMutation({
    mutationFn: async (values: any) => {
      const { error } = await supabase.from("promotions").insert(values);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promotions"] });
      toast.success("Promotion created successfully");
      setOpen(false);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to create promotion");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...values }: any) => {
      const { error } = await supabase
        .from("promotions")
        .update(values)
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promotions"] });
      toast.success("Promotion updated successfully");
      setOpen(false);
      setEditingPromotion(null);
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update promotion");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("promotions").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["promotions"] });
      toast.success("Promotion deleted successfully");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to delete promotion");
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const values = {
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      promotion_type: formData.get("promotion_type") as string,
      discount_value: parseFloat(formData.get("discount_value") as string),
      min_order_amount: parseFloat(formData.get("min_order_amount") as string) || 0,
      max_discount_amount: parseFloat(formData.get("max_discount_amount") as string) || null,
      start_date: formData.get("start_date") as string,
      end_date: formData.get("end_date") as string,
      branch_id: (formData.get("branch_id") as string) || null,
      active: formData.get("active") === "on",
    };

    if (editingPromotion) {
      updateMutation.mutate({ id: editingPromotion.id, ...values });
    } else {
      createMutation.mutate(values);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-foreground">Promotions & Discounts</h2>
          <p className="text-muted-foreground">Manage special offers and promotional campaigns</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Create Promotion
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingPromotion ? "Edit Promotion" : "Create New Promotion"}
              </DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Promotion Name</Label>
                <Input
                  id="name"
                  name="name"
                  placeholder="e.g., Summer Special 20% Off"
                  defaultValue={editingPromotion?.name}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder="Describe the promotion..."
                  defaultValue={editingPromotion?.description}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="promotion_type">Type</Label>
                  <Select
                    name="promotion_type"
                    defaultValue={editingPromotion?.promotion_type || "percentage"}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Percentage Discount</SelectItem>
                      <SelectItem value="fixed">Fixed Amount Off</SelectItem>
                      <SelectItem value="bogo">Buy One Get One</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="discount_value">Discount Value</Label>
                  <Input
                    id="discount_value"
                    name="discount_value"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 20 for 20%"
                    defaultValue={editingPromotion?.discount_value}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="min_order_amount">Min Order Amount (Rs.)</Label>
                  <Input
                    id="min_order_amount"
                    name="min_order_amount"
                    type="number"
                    step="0.01"
                    placeholder="0"
                    defaultValue={editingPromotion?.min_order_amount || 0}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="max_discount_amount">Max Discount (Rs.)</Label>
                  <Input
                    id="max_discount_amount"
                    name="max_discount_amount"
                    type="number"
                    step="0.01"
                    placeholder="Optional"
                    defaultValue={editingPromotion?.max_discount_amount}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date</Label>
                  <Input
                    id="start_date"
                    name="start_date"
                    type="datetime-local"
                    defaultValue={
                      editingPromotion?.start_date
                        ? format(new Date(editingPromotion.start_date), "yyyy-MM-dd'T'HH:mm")
                        : ""
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date</Label>
                  <Input
                    id="end_date"
                    name="end_date"
                    type="datetime-local"
                    defaultValue={
                      editingPromotion?.end_date
                        ? format(new Date(editingPromotion.end_date), "yyyy-MM-dd'T'HH:mm")
                        : ""
                    }
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="branch_id">Branch (Optional - Leave empty for all branches)</Label>
                <Select name="branch_id" defaultValue={editingPromotion?.branch_id || ""}>
                  <SelectTrigger>
                    <SelectValue placeholder="All Branches" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All Branches</SelectItem>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id}>
                        {branch.branch_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="active"
                  name="active"
                  defaultChecked={editingPromotion?.active ?? true}
                />
                <Label htmlFor="active">Active</Label>
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setOpen(false);
                    setEditingPromotion(null);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit">
                  {editingPromotion ? "Update" : "Create"} Promotion
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4">
        {promotions.map((promotion) => (
          <Card key={promotion.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-xl">{promotion.name}</CardTitle>
                    {promotion.active ? (
                      <Badge className="bg-success">Active</Badge>
                    ) : (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                    {promotion.promotion_type === "percentage" && (
                      <Badge variant="outline" className="gap-1">
                        <Percent className="w-3 h-3" />
                        {promotion.discount_value}%
                      </Badge>
                    )}
                    {promotion.promotion_type === "fixed" && (
                      <Badge variant="outline" className="gap-1">
                        <DollarSign className="w-3 h-3" />
                        Rs. {promotion.discount_value}
                      </Badge>
                    )}
                    {promotion.promotion_type === "bogo" && (
                      <Badge variant="outline" className="gap-1">
                        <Tag className="w-3 h-3" />
                        BOGO
                      </Badge>
                    )}
                  </div>
                  {promotion.description && (
                    <p className="text-sm text-muted-foreground">{promotion.description}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingPromotion(promotion);
                      setOpen(true);
                    }}
                  >
                    <Pencil className="w-4 h-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      if (confirm("Are you sure you want to delete this promotion?")) {
                        deleteMutation.mutate(promotion.id);
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Valid Period</p>
                  <p className="font-medium">
                    {format(new Date(promotion.start_date), "MMM dd, yyyy")} -{" "}
                    {format(new Date(promotion.end_date), "MMM dd, yyyy")}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Min Order</p>
                  <p className="font-medium">Rs. {promotion.min_order_amount}</p>
                </div>
                {promotion.max_discount_amount && (
                  <div>
                    <p className="text-muted-foreground">Max Discount</p>
                    <p className="font-medium">Rs. {promotion.max_discount_amount}</p>
                  </div>
                )}
                <div>
                  <p className="text-muted-foreground">Branch</p>
                  <p className="font-medium">
                    {promotion.branches?.branch_name || "All Branches"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
