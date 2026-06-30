import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import { useState } from "react";

interface MenuGridProps {
  onItemSelect: (item: any) => void;
}

export const MenuGrid = ({ onItemSelect }: MenuGridProps) => {
  const [viewMode, setViewMode] = useState<"items" | "combos">("items");

  const { data: categories, isLoading: categoriesLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data;
    },
  });

  const { data: menuItems, isLoading: itemsLoading } = useQuery({
    queryKey: ["menu_items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*, categories(*)")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data;
    },
    enabled: viewMode === "items",
  });

  const { data: combos, isLoading: combosLoading } = useQuery({
    queryKey: ["combos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("combos")
        .select(`
          *,
          combo_items (
            *,
            menu_items (name, base_price)
          )
        `)
        .eq("active", true)
        .order("name");
      if (error) throw error;
      return data;
    },
    enabled: viewMode === "combos",
  });

  if (categoriesLoading || itemsLoading || combosLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="flex gap-2 p-4 pb-2 sticky top-0 bg-background z-10">
        <Button
          variant={viewMode === "items" ? "default" : "outline"}
          onClick={() => setViewMode("items")}
          size="sm"
        >
          Menu Items
        </Button>
        <Button
          variant={viewMode === "combos" ? "default" : "outline"}
          onClick={() => setViewMode("combos")}
          size="sm"
        >
          Combo Meals
        </Button>
      </div>

      {viewMode === "items" && (
        <div className="p-4">
          {categories?.map((category) => {
            const items = menuItems?.filter((item) => item.category_id === category.id);
            if (!items || items.length === 0) return null;

            return (
              <div key={category.id} className="mb-8">
                <div
                  className="mb-4 px-4 py-2 rounded-lg inline-block font-bold text-lg"
                  style={{
                    backgroundColor: `${category.color}20`,
                    color: category.color,
                  }}
                >
                  {category.name}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {items.map((item) => (
                    <Card
                      key={item.id}
                      className="group relative overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-105"
                      onClick={() => onItemSelect(item)}
                    >
                      <div className="p-4 h-full flex flex-col">
                        <div className="flex-1 flex flex-col justify-center items-center text-center mb-3">
                          <div
                            className="w-16 h-16 rounded-full mb-3 flex items-center justify-center text-3xl font-bold"
                            style={{
                              backgroundColor: `${category.color}20`,
                              color: category.color,
                            }}
                          >
                            {item.name.charAt(0)}
                          </div>
                          <h3 className="font-bold text-base leading-tight mb-1">
                            {item.name}
                          </h3>
                          <p className="text-2xl font-bold text-primary">
                            Rs {item.base_price}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          className="w-full opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => {
                            e.stopPropagation();
                            onItemSelect(item);
                          }}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          Add
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === "combos" && (
        <div className="p-4">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {combos?.map((combo) => (
              <Card
                key={combo.id}
                className="group relative overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer hover:scale-105 border-2 border-primary"
                onClick={() => onItemSelect({ ...combo, isCombo: true })}
              >
                <div className="p-4 h-full flex flex-col">
                  <div className="flex-1 flex flex-col justify-center items-center text-center mb-3">
                    <div className="w-16 h-16 rounded-full mb-3 flex items-center justify-center text-3xl font-bold bg-primary/20 text-primary">
                      🍱
                    </div>
                    <h3 className="font-bold text-base leading-tight mb-2">
                      {combo.name}
                    </h3>
                    <div className="text-xs text-muted-foreground mb-2">
                      {combo.combo_items?.map((item: any) => (
                        <div key={item.id}>
                          {item.quantity}x {item.menu_items?.name}
                        </div>
                      ))}
                    </div>
                    <p className="text-2xl font-bold text-primary">
                      Rs {combo.combo_price}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    className="w-full opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => {
                      e.stopPropagation();
                      onItemSelect({ ...combo, isCombo: true });
                    }}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
