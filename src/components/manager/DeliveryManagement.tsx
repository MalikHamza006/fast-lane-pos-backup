import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Truck, MapPin, Clock, Phone, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function DeliveryManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: deliveries = [] } = useQuery({
    queryKey: ["deliveries"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deliveries")
        .select(`
          *,
          orders(*),
          delivery_drivers(*)
        `)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    refetchInterval: 5000,
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ["delivery-drivers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("delivery_drivers")
        .select("*")
        .eq("active", true)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel("deliveries-channel")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "deliveries",
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ["deliveries"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const assignDriver = useMutation({
    mutationFn: async ({ deliveryId, driverId }: { deliveryId: string; driverId: string }) => {
      const { error } = await supabase
        .from("deliveries")
        .update({
          driver_id: driverId,
          status: "assigned",
          assigned_at: new Date().toISOString(),
        })
        .eq("id", deliveryId);

      if (error) throw error;

      // Update driver status
      await supabase
        .from("delivery_drivers")
        .update({ status: "on_delivery" })
        .eq("id", driverId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["delivery-drivers"] });
      toast({ title: "Driver assigned successfully" });
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const updates: any = { status };

      if (status === "picked_up") {
        updates.picked_up_at = new Date().toISOString();
      } else if (status === "delivered") {
        updates.delivered_at = new Date().toISOString();
        
        // Get delivery to find driver
        const { data: delivery } = await supabase
          .from("deliveries")
          .select("driver_id")
          .eq("id", id)
          .single();

        // Update driver status back to available
        if (delivery?.driver_id) {
          await supabase
            .from("delivery_drivers")
            .update({ status: "available" })
            .eq("id", delivery.driver_id);
        }
      }

      const { error } = await supabase
        .from("deliveries")
        .update(updates)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deliveries"] });
      queryClient.invalidateQueries({ queryKey: ["delivery-drivers"] });
      toast({ title: "Status updated" });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "outline";
      case "assigned":
        return "secondary";
      case "picked_up":
        return "default";
      case "in_transit":
        return "default";
      case "delivered":
        return "outline";
      case "failed":
        return "destructive";
      default:
        return "outline";
    }
  };

  const availableDrivers = drivers.filter((d) => d.status === "available");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {deliveries.filter((d) => d.status === "pending").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Transit</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {deliveries.filter((d) => d.status === "in_transit" || d.status === "picked_up").length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Delivered Today</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {deliveries.filter((d) => {
                if (d.status !== "delivered" || !d.delivered_at) return false;
                const today = new Date().toDateString();
                return new Date(d.delivered_at).toDateString() === today;
              }).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Drivers</CardTitle>
            <Truck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{availableDrivers.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {deliveries.map((delivery) => (
          <Card key={delivery.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg">Order #{delivery.orders?.order_number}</CardTitle>
                <Badge variant={getStatusColor(delivery.status)}>{delivery.status}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-start gap-2 text-sm">
                <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span className="break-words">{delivery.customer_address}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4" />
                <span>{delivery.customer_phone}</span>
              </div>
              {delivery.delivery_drivers && (
                <div className="flex items-center gap-2 text-sm">
                  <Truck className="h-4 w-4" />
                  <span>{delivery.delivery_drivers.full_name}</span>
                  <Badge variant="secondary" className="text-xs">
                    {delivery.delivery_drivers.vehicle_type}
                  </Badge>
                </div>
              )}
              {delivery.delivery_notes && (
                <p className="text-xs text-muted-foreground">{delivery.delivery_notes}</p>
              )}

              <div className="space-y-2 pt-2">
                {delivery.status === "pending" && (
                  <Select
                    onValueChange={(value) =>
                      assignDriver.mutate({ deliveryId: delivery.id, driverId: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Assign driver" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableDrivers.map((driver) => (
                        <SelectItem key={driver.id} value={driver.id}>
                          {driver.full_name} - {driver.vehicle_type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {delivery.status === "assigned" && (
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => updateStatus.mutate({ id: delivery.id, status: "picked_up" })}
                  >
                    Mark as Picked Up
                  </Button>
                )}

                {delivery.status === "picked_up" && (
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => updateStatus.mutate({ id: delivery.id, status: "in_transit" })}
                  >
                    In Transit
                  </Button>
                )}

                {delivery.status === "in_transit" && (
                  <Button
                    size="sm"
                    className="w-full"
                    onClick={() => updateStatus.mutate({ id: delivery.id, status: "delivered" })}
                  >
                    Mark as Delivered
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
