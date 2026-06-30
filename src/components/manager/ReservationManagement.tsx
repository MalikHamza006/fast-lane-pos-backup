import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Clock, Phone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function ReservationManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    customerName: "",
    customerPhone: "",
    partySize: 2,
    reservationDate: "",
    reservationTime: "",
    tableId: "",
    branchId: "",
    specialRequests: "",
  });

  const { data: reservations = [] } = useQuery({
    queryKey: ["reservations"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservations")
        .select(`
          *,
          customers(*),
          restaurant_tables(*),
          branches(*)
        `)
        .order("reservation_date", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase.from("branches").select("*").eq("active", true);
      if (error) throw error;
      return data;
    },
  });

  const { data: tables = [] } = useQuery({
    queryKey: ["tables", formData.branchId],
    queryFn: async () => {
      if (!formData.branchId) return [];
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("*")
        .eq("branch_id", formData.branchId)
        .order("table_number");
      if (error) throw error;
      return data;
    },
    enabled: !!formData.branchId,
  });

  const createReservation = useMutation({
    mutationFn: async () => {
      // Create or get customer
      let customer;
      const { data: existingCustomer } = await supabase
        .from("customers")
        .select("*")
        .eq("phone", formData.customerPhone)
        .single();

      if (existingCustomer) {
        customer = existingCustomer;
      } else {
        const { data: newCustomer, error: customerError } = await supabase
          .from("customers")
          .insert({ name: formData.customerName, phone: formData.customerPhone })
          .select()
          .single();
        if (customerError) throw customerError;
        customer = newCustomer;
      }

      const reservationDateTime = new Date(`${formData.reservationDate}T${formData.reservationTime}`);

      const { error } = await supabase.from("reservations").insert({
        customer_id: customer.id,
        table_id: formData.tableId,
        branch_id: formData.branchId,
        reservation_date: reservationDateTime.toISOString(),
        party_size: formData.partySize,
        special_requests: formData.specialRequests,
        status: "pending",
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Reservation created successfully" });
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      setIsOpen(false);
      setFormData({
        customerName: "",
        customerPhone: "",
        partySize: 2,
        reservationDate: "",
        reservationTime: "",
        tableId: "",
        branchId: "",
        specialRequests: "",
      });
    },
    onError: () => {
      toast({ title: "Failed to create reservation", variant: "destructive" });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("reservations")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reservations"] });
      toast({ title: "Reservation updated" });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed":
        return "default";
      case "seated":
        return "secondary";
      case "completed":
        return "outline";
      case "cancelled":
        return "destructive";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Reservations</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>New Reservation</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create Reservation</DialogTitle>
              <DialogDescription>Add a new table reservation</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Customer Name</Label>
                <Input
                  value={formData.customerName}
                  onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                />
              </div>
              <div>
                <Label>Phone Number</Label>
                <Input
                  value={formData.customerPhone}
                  onChange={(e) => setFormData({ ...formData, customerPhone: e.target.value })}
                />
              </div>
              <div>
                <Label>Branch</Label>
                <Select value={formData.branchId} onValueChange={(value) => setFormData({ ...formData, branchId: value })}>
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
                <Label>Table</Label>
                <Select value={formData.tableId} onValueChange={(value) => setFormData({ ...formData, tableId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select table" />
                  </SelectTrigger>
                  <SelectContent>
                    {tables.map((table) => (
                      <SelectItem key={table.id} value={table.id}>
                        Table {table.table_number} ({table.seats} seats)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Date</Label>
                  <Input
                    type="date"
                    value={formData.reservationDate}
                    onChange={(e) => setFormData({ ...formData, reservationDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Time</Label>
                  <Input
                    type="time"
                    value={formData.reservationTime}
                    onChange={(e) => setFormData({ ...formData, reservationTime: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>Party Size</Label>
                <Input
                  type="number"
                  min="1"
                  value={formData.partySize}
                  onChange={(e) => setFormData({ ...formData, partySize: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Special Requests</Label>
                <Input
                  value={formData.specialRequests}
                  onChange={(e) => setFormData({ ...formData, specialRequests: e.target.value })}
                />
              </div>
              <Button onClick={() => createReservation.mutate()} className="w-full">
                Create Reservation
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {reservations.map((reservation) => (
          <Card key={reservation.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">{reservation.customers?.name}</CardTitle>
                <Badge variant={getStatusColor(reservation.status)}>{reservation.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4" />
                <span>{new Date(reservation.reservation_date).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4" />
                <span>{new Date(reservation.reservation_date).toLocaleTimeString()}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="h-4 w-4" />
                <span>{reservation.party_size} guests</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4" />
                <span>{reservation.customers?.phone}</span>
              </div>
              {reservation.special_requests && (
                <p className="text-xs text-muted-foreground mt-2">{reservation.special_requests}</p>
              )}
              <div className="flex gap-2 mt-4">
                {reservation.status === "pending" && (
                  <Button
                    size="sm"
                    onClick={() => updateStatus.mutate({ id: reservation.id, status: "confirmed" })}
                  >
                    Confirm
                  </Button>
                )}
                {reservation.status === "confirmed" && (
                  <Button
                    size="sm"
                    onClick={() => updateStatus.mutate({ id: reservation.id, status: "seated" })}
                  >
                    Seat
                  </Button>
                )}
                {reservation.status === "seated" && (
                  <Button
                    size="sm"
                    onClick={() => updateStatus.mutate({ id: reservation.id, status: "completed" })}
                  >
                    Complete
                  </Button>
                )}
                {(reservation.status === "pending" || reservation.status === "confirmed") && (
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => updateStatus.mutate({ id: reservation.id, status: "cancelled" })}
                  >
                    Cancel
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
