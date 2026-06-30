import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

export function MenuManagement() {
  const { data: categories } = useQuery({
    queryKey: ["categories-with-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select(`
          *,
          menu_items (*)
        `)
        .order("display_order");

      if (error) throw error;
      return data;
    },
  });

  const toggleItemActive = async (itemId: string, currentActive: boolean) => {
    const { error } = await supabase
      .from("menu_items")
      .update({ active: !currentActive })
      .eq("id", itemId);

    if (error) {
      toast.error("Failed to update item status");
    } else {
      toast.success(`Item ${!currentActive ? "activated" : "deactivated"}`);
    }
  };

  return (
    <div className="space-y-6">
      {categories?.map((category) => (
        <Card key={category.id}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: category.color }}
              />
              {category.name}
              <Badge variant="secondary" className="ml-2">
                {category.menu_items?.length || 0} items
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Prep Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {category.menu_items?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell>Rs. {Number(item.base_price).toFixed(0)}</TableCell>
                    <TableCell>{item.prep_time_seconds}s</TableCell>
                    <TableCell>
                      <Badge variant={item.active ? "default" : "secondary"}>
                        {item.active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={item.active ?? true}
                        onCheckedChange={() => toggleItemActive(item.id, item.active ?? true)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
