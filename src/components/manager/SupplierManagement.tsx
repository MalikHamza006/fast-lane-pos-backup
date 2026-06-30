import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Truck, Phone, Mail, Plus, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SupplierManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isSupplierOpen, setIsSupplierOpen] = useState(false);
  const [isPOOpen, setIsPOOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState("");
  const [poItems, setPOItems] = useState<Array<{ componentId: string; quantity: number; unitPrice: number }>>([]);

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    contactName: "",
    phone: "",
    email: "",
    address: "",
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("suppliers")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const { data: purchaseOrders = [] } = useQuery({
    queryKey: ["purchase-orders"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("purchase_orders")
        .select(`
          *,
          suppliers(*),
          purchase_order_items(*, inventory_components(*))
        `)
        .order("order_date", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: inventory = [] } = useQuery({
    queryKey: ["inventory-components"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("inventory_components")
        .select("*")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  const createSupplier = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("suppliers").insert(supplierForm);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Supplier created successfully" });
      queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      setIsSupplierOpen(false);
      setSupplierForm({ name: "", contactName: "", phone: "", email: "", address: "" });
    },
  });

  const createPurchaseOrder = useMutation({
    mutationFn: async () => {
      const orderNumber = `PO-${Date.now()}`;
      const totalAmount = poItems.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);

      const { data: po, error: poError } = await supabase
        .from("purchase_orders")
        .insert({
          supplier_id: selectedSupplier,
          order_number: orderNumber,
          total_amount: totalAmount,
          status: "pending",
        })
        .select()
        .single();

      if (poError) throw poError;

      const items = poItems.map((item) => ({
        purchase_order_id: po.id,
        inventory_component_id: item.componentId,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        subtotal: item.quantity * item.unitPrice,
      }));

      const { error: itemsError } = await supabase
        .from("purchase_order_items")
        .insert(items);

      if (itemsError) throw itemsError;
    },
    onSuccess: () => {
      toast({ title: "Purchase order created successfully" });
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
      setIsPOOpen(false);
      setPOItems([]);
      setSelectedSupplier("");
    },
  });

  const updatePOStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("purchase_orders")
        .update({ status })
        .eq("id", id);
      if (error) throw error;

      // If received, update inventory
      if (status === "received") {
        const { data: po } = await supabase
          .from("purchase_orders")
          .select("purchase_order_items(*)")
          .eq("id", id)
          .single();

        if (po?.purchase_order_items) {
          for (const item of po.purchase_order_items) {
            const { data: component } = await supabase
              .from("inventory_components")
              .select("current_stock")
              .eq("id", item.inventory_component_id)
              .single();

            if (component) {
              await supabase
                .from("inventory_components")
                .update({
                  current_stock: component.current_stock + item.quantity,
                  last_restocked_at: new Date().toISOString(),
                })
                .eq("id", item.inventory_component_id);
            }
          }
        }
      }
    },
    onSuccess: () => {
      toast({ title: "Status updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["purchase-orders"] });
    },
  });

  const addPOItem = () => {
    setPOItems([...poItems, { componentId: "", quantity: 0, unitPrice: 0 }]);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Supplier Management</h2>
        <div className="flex gap-2">
          <Dialog open={isSupplierOpen} onOpenChange={setIsSupplierOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Add Supplier
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Supplier</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Supplier Name</Label>
                  <Input
                    value={supplierForm.name}
                    onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Contact Name</Label>
                  <Input
                    value={supplierForm.contactName}
                    onChange={(e) => setSupplierForm({ ...supplierForm, contactName: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Phone</Label>
                  <Input
                    value={supplierForm.phone}
                    onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Email</Label>
                  <Input
                    type="email"
                    value={supplierForm.email}
                    onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Address</Label>
                  <Textarea
                    value={supplierForm.address}
                    onChange={(e) => setSupplierForm({ ...supplierForm, address: e.target.value })}
                  />
                </div>
                <Button onClick={() => createSupplier.mutate()} className="w-full">
                  Create Supplier
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isPOOpen} onOpenChange={setIsPOOpen}>
            <DialogTrigger asChild>
              <Button>
                <Package className="mr-2 h-4 w-4" />
                New Purchase Order
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Create Purchase Order</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Supplier</Label>
                  <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select supplier" />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((supplier) => (
                        <SelectItem key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <Label>Items</Label>
                    <Button size="sm" variant="outline" onClick={addPOItem}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                  {poItems.map((item, index) => (
                    <div key={index} className="flex gap-2 mb-2">
                      <Select
                        value={item.componentId}
                        onValueChange={(val) => {
                          const newItems = [...poItems];
                          newItems[index].componentId = val;
                          setPOItems(newItems);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Item" />
                        </SelectTrigger>
                        <SelectContent>
                          {inventory.map((inv) => (
                            <SelectItem key={inv.id} value={inv.id}>
                              {inv.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        type="number"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => {
                          const newItems = [...poItems];
                          newItems[index].quantity = parseFloat(e.target.value);
                          setPOItems(newItems);
                        }}
                        className="w-24"
                      />
                      <Input
                        type="number"
                        placeholder="Price"
                        value={item.unitPrice}
                        onChange={(e) => {
                          const newItems = [...poItems];
                          newItems[index].unitPrice = parseFloat(e.target.value);
                          setPOItems(newItems);
                        }}
                        className="w-24"
                      />
                    </div>
                  ))}
                </div>

                <Button onClick={() => createPurchaseOrder.mutate()} className="w-full">
                  Create Order
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Suppliers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell className="font-medium">{supplier.name}</TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3" />
                          {supplier.phone}
                        </div>
                        {supplier.email && (
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Mail className="h-3 w-3" />
                            {supplier.email}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={supplier.active ? "default" : "secondary"}>
                        {supplier.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Recent Purchase Orders
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchaseOrders.slice(0, 10).map((po: any) => (
                  <TableRow key={po.id}>
                    <TableCell className="font-medium">{po.order_number}</TableCell>
                    <TableCell>{po.suppliers?.name}</TableCell>
                    <TableCell>Rs. {po.total_amount?.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          po.status === "received"
                            ? "default"
                            : po.status === "pending"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {po.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {po.status === "pending" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            updatePOStatus.mutate({ id: po.id, status: "received" })
                          }
                        >
                          Mark Received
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
    </div>
  );
}
