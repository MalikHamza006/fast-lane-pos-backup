import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Users, X } from "lucide-react";
import { toast } from "sonner";

export function TableManagement() {
  const queryClient = useQueryClient();

  const { data: tables } = useQuery({
    queryKey: ["restaurant-tables"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("restaurant_tables")
        .select(`
          *,
          orders (order_number, status, total_amount)
        `)
        .order("table_number");

      if (error) throw error;
      return data;
    },
    refetchInterval: 5000,
  });

  const updateTableMutation = useMutation({
    mutationFn: async ({ tableId, status }: { tableId: string; status: string }) => {
      const { error } = await supabase
        .from("restaurant_tables")
        .update({ status })
        .eq("id", tableId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant-tables"] });
      toast.success("Table status updated");
    },
    onError: () => toast.error("Failed to update table"),
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "available":
        return "bg-green-100 border-green-500 hover:bg-green-200";
      case "occupied":
        return "bg-red-100 border-red-500 hover:bg-red-200";
      case "reserved":
        return "bg-yellow-100 border-yellow-500 hover:bg-yellow-200";
      case "maintenance":
        return "bg-gray-100 border-gray-500 hover:bg-gray-200";
      default:
        return "bg-white";
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "available":
        return "default";
      case "occupied":
        return "destructive";
      case "reserved":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4 items-center">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-500 rounded"></div>
          <span className="text-sm">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-500 rounded"></div>
          <span className="text-sm">Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-500 rounded"></div>
          <span className="text-sm">Reserved</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-500 rounded"></div>
          <span className="text-sm">Maintenance</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {tables?.map((table) => (
          <Card
            key={table.id}
            className={cn(
              "cursor-pointer transition-all border-4",
              getStatusColor(table.status)
            )}
          >
            <CardContent className="p-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold">#{table.table_number}</div>
                  <Users className="h-5 w-5 text-muted-foreground" />
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Seats:</span>
                    <span className="text-sm font-medium">{table.seats}</span>
                  </div>
                  
                  <Badge variant={getStatusBadgeVariant(table.status)} className="w-full justify-center">
                    {table.status}
                  </Badge>

                  {table.orders && (
                    <div className="text-xs text-muted-foreground">
                      Order #{table.orders.order_number}
                      <br />
                      Rs. {Number(table.orders.total_amount).toFixed(0)}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  {table.status !== "available" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateTableMutation.mutate({
                          tableId: table.id,
                          status: "available",
                        })
                      }
                      className="text-xs"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  )}
                  {table.status !== "occupied" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateTableMutation.mutate({
                          tableId: table.id,
                          status: "occupied",
                        })
                      }
                      className="text-xs"
                    >
                      Occupy
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
