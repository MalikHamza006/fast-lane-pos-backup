import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export function ComboManagement() {
  const { data: combos, refetch } = useQuery({
    queryKey: ["combos-management"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("combos")
        .select(`
          *,
          combo_items (
            *,
            menu_items (name)
          )
        `)
        .order("name");

      if (error) throw error;
      return data;
    },
  });

  const toggleComboActive = async (comboId: string, currentActive: boolean) => {
    const { error } = await supabase
      .from("combos")
      .update({ active: !currentActive })
      .eq("id", comboId);

    if (error) {
      toast.error("Failed to update combo status");
    } else {
      toast.success(`Combo ${!currentActive ? "activated" : "deactivated"}`);
      refetch();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Combo Meals</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {combos?.map((combo) => (
                <TableRow key={combo.id}>
                  <TableCell className="font-medium">{combo.name}</TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      {combo.combo_items?.map((item) => (
                        <div key={item.id} className="text-sm">
                          {item.quantity}x {item.menu_items?.name}
                        </div>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>Rs. {Number(combo.combo_price).toFixed(0)}</TableCell>
                  <TableCell>
                    <Badge variant={combo.active ? "default" : "secondary"}>
                      {combo.active ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={combo.active ?? true}
                      onCheckedChange={() => toggleComboActive(combo.id, combo.active ?? true)}
                    />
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
