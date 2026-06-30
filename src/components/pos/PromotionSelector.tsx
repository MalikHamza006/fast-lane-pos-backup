import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tag, Percent } from "lucide-react";

interface Promotion {
  id: string;
  name: string;
  description: string;
  promotion_type: string;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  start_date: string;
  end_date: string;
}

interface PromotionSelectorProps {
  orderTotal: number;
  onSelectPromotion: (promotion: Promotion | null) => void;
  selectedPromotion: Promotion | null;
}

export function PromotionSelector({ orderTotal, onSelectPromotion, selectedPromotion }: PromotionSelectorProps) {
  const { data: promotions = [] } = useQuery({
    queryKey: ["active-promotions"],
    queryFn: async () => {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("promotions")
        .select("*")
        .eq("active", true)
        .lte("start_date", now)
        .gte("end_date", now)
        .order("discount_value", { ascending: false });
      if (error) throw error;
      return data as Promotion[];
    },
  });

  const applicablePromotions = promotions.filter(
    (promo) => orderTotal >= promo.min_order_amount
  );

  const calculateDiscount = (promo: Promotion) => {
    let discount = 0;
    if (promo.promotion_type === "percentage") {
      discount = (orderTotal * promo.discount_value) / 100;
      if (promo.max_discount_amount) {
        discount = Math.min(discount, promo.max_discount_amount);
      }
    } else if (promo.promotion_type === "fixed_amount") {
      discount = promo.discount_value;
    }
    return discount;
  };

  if (applicablePromotions.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Tag className="h-4 w-4" />
        Available Promotions
      </div>
      <div className="space-y-2">
        {applicablePromotions.map((promo) => {
          const discount = calculateDiscount(promo);
          const isSelected = selectedPromotion?.id === promo.id;
          
          return (
            <Card
              key={promo.id}
              className={`cursor-pointer transition-all hover:shadow-md ${
                isSelected ? "ring-2 ring-primary" : ""
              }`}
              onClick={() => onSelectPromotion(isSelected ? null : promo)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <Percent className="h-4 w-4 text-primary" />
                      <p className="font-semibold">{promo.name}</p>
                    </div>
                    {promo.description && (
                      <p className="text-sm text-muted-foreground mb-2">
                        {promo.description}
                      </p>
                    )}
                    <div className="flex gap-2">
                      <Badge variant="secondary">
                        {promo.promotion_type === "percentage"
                          ? `${promo.discount_value}% off`
                          : `Rs. ${promo.discount_value} off`}
                      </Badge>
                      {promo.min_order_amount > 0 && (
                        <Badge variant="outline">
                          Min: Rs. {promo.min_order_amount}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">You save</p>
                    <p className="text-xl font-bold text-green-600">
                      Rs. {discount.toFixed(0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
