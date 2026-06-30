import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ChefHat, Plus, Trash2, Package } from "lucide-react";

export function RecipeManagement() {
  const queryClient = useQueryClient();
  const [isAddingRecipe, setIsAddingRecipe] = useState(false);
  const [selectedMenuItem, setSelectedMenuItem] = useState("");
  const [selectedComponent, setSelectedComponent] = useState("");
  const [quantity, setQuantity] = useState("");

  const { data: menuItems = [] } = useQuery({
    queryKey: ["menu-items-with-recipes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select(`
          *,
          categories (name),
          recipes (
            *,
            inventory_components (name, unit, cost_per_unit)
          )
        `)
        .order("name");

      if (error) throw error;
      return data;
    },
  });

  const { data: inventoryComponents = [] } = useQuery({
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

  const addRecipeMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMenuItem || !selectedComponent || !quantity) {
        throw new Error("All fields are required");
      }

      const { error } = await supabase.from("recipes").insert({
        menu_item_id: selectedMenuItem,
        inventory_component_id: selectedComponent,
        quantity_used: parseFloat(quantity),
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Recipe ingredient added");
      queryClient.invalidateQueries({ queryKey: ["menu-items-with-recipes"] });
      setIsAddingRecipe(false);
      setSelectedMenuItem("");
      setSelectedComponent("");
      setQuantity("");
    },
    onError: () => toast.error("Failed to add recipe ingredient"),
  });

  const deleteRecipeMutation = useMutation({
    mutationFn: async (recipeId: string) => {
      const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Recipe ingredient removed");
      queryClient.invalidateQueries({ queryKey: ["menu-items-with-recipes"] });
    },
    onError: () => toast.error("Failed to remove ingredient"),
  });

  const calculateItemCost = (recipes: any[]) => {
    return recipes?.reduce((total, recipe) => {
      return total + (recipe.quantity_used * recipe.inventory_components.cost_per_unit);
    }, 0) || 0;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <ChefHat className="h-6 w-6" />
            Recipe Management
          </h2>
          <p className="text-muted-foreground">Link menu items to inventory components</p>
        </div>
        <Dialog open={isAddingRecipe} onOpenChange={setIsAddingRecipe}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Recipe Ingredient
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Recipe Ingredient</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Menu Item</Label>
                <Select value={selectedMenuItem} onValueChange={setSelectedMenuItem}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select menu item" />
                  </SelectTrigger>
                  <SelectContent>
                    {menuItems.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name} - {item.categories?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Inventory Component</Label>
                <Select value={selectedComponent} onValueChange={setSelectedComponent}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select component" />
                  </SelectTrigger>
                  <SelectContent>
                    {inventoryComponents.map((comp) => (
                      <SelectItem key={comp.id} value={comp.id}>
                        {comp.name} ({comp.unit})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Quantity Used</Label>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="e.g., 2.5"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <Button
                onClick={() => addRecipeMutation.mutate()}
                disabled={!selectedMenuItem || !selectedComponent || !quantity}
                className="w-full"
              >
                Add Ingredient
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Recipe Cards */}
      <div className="grid gap-4">
        {menuItems.map((item) => {
          const cost = calculateItemCost(item.recipes);
          const profit = item.base_price - cost;
          const profitMargin = item.base_price > 0 ? (profit / item.base_price) * 100 : 0;

          return (
            <Card key={item.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {item.name}
                      <Badge variant="outline">{item.categories?.name}</Badge>
                    </CardTitle>
                    <CardDescription>
                      Price: Rs. {item.base_price} | Cost: Rs. {cost.toFixed(2)} | Profit: Rs.{" "}
                      {profit.toFixed(2)} ({profitMargin.toFixed(1)}%)
                    </CardDescription>
                  </div>
                  <Badge
                    variant={profitMargin > 60 ? "default" : profitMargin > 40 ? "secondary" : "destructive"}
                    className={
                      profitMargin > 60
                        ? "bg-success"
                        : profitMargin > 40
                        ? "bg-warning"
                        : ""
                    }
                  >
                    {profitMargin > 60 ? "High Margin" : profitMargin > 40 ? "Good Margin" : "Low Margin"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {item.recipes && item.recipes.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Ingredient</TableHead>
                        <TableHead>Quantity</TableHead>
                        <TableHead>Unit Cost</TableHead>
                        <TableHead>Total Cost</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {item.recipes.map((recipe: any) => (
                        <TableRow key={recipe.id}>
                          <TableCell className="font-medium">
                            {recipe.inventory_components.name}
                          </TableCell>
                          <TableCell>
                            {recipe.quantity_used} {recipe.inventory_components.unit}
                          </TableCell>
                          <TableCell>Rs. {recipe.inventory_components.cost_per_unit}</TableCell>
                          <TableCell className="font-semibold">
                            Rs. {(recipe.quantity_used * recipe.inventory_components.cost_per_unit).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteRecipeMutation.mutate(recipe.id)}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                    <Package className="h-8 w-8 opacity-50" />
                    <p>No recipe ingredients added yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
