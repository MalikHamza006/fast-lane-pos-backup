import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface SmartRecommendationsProps {
  onSelectItem: (item: any) => void;
}

export function SmartRecommendations({ onSelectItem }: SmartRecommendationsProps) {
  const { data: recommendations, isLoading } = useQuery({
    queryKey: ["smart-recommendations"],
    queryFn: async () => {
      // Get order history from last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: orders, error } = await supabase
        .from("orders")
        .select(`
          *,
          order_items(
            quantity,
            menu_items(*)
          )
        `)
        .gte("created_at", thirtyDaysAgo.toISOString())
        .eq("status", "completed");

      if (error) throw error;

      // Count item frequency
      const itemCounts = new Map<string, { item: any; count: number }>();

      orders.forEach((order) => {
        order.order_items?.forEach((orderItem: any) => {
          const item = orderItem.menu_items;
          if (item) {
            const existing = itemCounts.get(item.id);
            if (existing) {
              existing.count += orderItem.quantity;
            } else {
              itemCounts.set(item.id, { item, count: orderItem.quantity });
            }
          }
        });
      });

      // Get top 6 items
      const topItems = Array.from(itemCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      return topItems;
    },
    refetchInterval: 300000, // Refresh every 5 minutes
  });

  if (isLoading) {
    return (
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-5 w-5 text-primary" />
          <h3 className="font-semibold">Smart Recommendations</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </Card>
    );
  }

  if (!recommendations || recommendations.length === 0) {
    return null;
  }

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles className="h-5 w-5 text-primary" />
        <h3 className="font-semibold">Smart Recommendations</h3>
        <Badge variant="secondary" className="ml-auto">
          <TrendingUp className="h-3 w-3 mr-1" />
          Popular
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {recommendations.map(({ item, count }) => (
          <Button
            key={item.id}
            variant="outline"
            className="h-auto flex-col items-start p-3 hover:border-primary"
            onClick={() => onSelectItem(item)}
          >
            {item.image_url && (
              <img
                src={item.image_url}
                alt={item.name}
                className="w-full h-16 object-cover rounded mb-2"
              />
            )}
            <div className="text-left w-full">
              <p className="font-semibold text-sm truncate">{item.name}</p>
              <div className="flex items-center justify-between mt-1">
                <p className="text-xs text-muted-foreground">Rs. {item.base_price}</p>
                <Badge variant="secondary" className="text-xs">
                  {count}x sold
                </Badge>
              </div>
            </div>
          </Button>
        ))}
      </div>
    </Card>
  );
}
