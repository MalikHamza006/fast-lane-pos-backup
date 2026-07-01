import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LiveChat } from "@/components/chat/LiveChat";

// Sophisticated 3-Color Combo Scheme
// Primary: Charcoal Gray (#2c3e50) - Professional, Elegant, Premium
// Secondary: Teal Blue (#3498db) - Trust, Calm, Fresh
// Accent: Coral Orange (#e67e22) - Energy, Appetite, Warmth

const COLORS = {
  primary: "#2c3e50",
  primaryLight: "#34495e",
  primaryDark: "#1a252f",
  secondary: "#3498db",
  secondaryLight: "#5dade2",
  secondaryDark: "#2e86c1",
  accent: "#e67e22",
  accentLight: "#f39c12",
  accentDark: "#d35400",
  background: "#f0f2f5",
  card: "#ffffff",
  text: "#2c3e50",
  textLight: "#7f8c8d",
  border: "#e8ecf1",
  gold: "#f1c40f",
  success: "#27ae60",
  warning: "#f39c12",
  danger: "#e74c3c",
};

export default function MenuBoard() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // CATEGORIES
  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("active", true);

      if (error) throw error;
      return data || [];
    },
  });

  // MENU ITEMS
  const { data: menuItems = [], isLoading: menuLoading } = useQuery({
    queryKey: ["menu-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("active", true);

      if (error) throw error;
      return data || [];
    },
  });

  // PROMOTIONS
  const { data: promotions = [] } = useQuery({
    queryKey: ["active-promotions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("promotions")
        .select("*")
        .eq("active", true);

      if (error) throw error;
      return data || [];
    },
  });

  if (catLoading || menuLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: COLORS.background }}>
        <div className="text-center">
          <div className="text-6xl mb-4">🍽️</div>
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-8 h-8 border-4 border-t-transparent rounded-full animate-spin" style={{ borderColor: COLORS.secondary }} />
          </div>
          <p className="text-2xl font-semibold" style={{ color: COLORS.primary }}>Loading Menu...</p>
          <p className="mt-2" style={{ color: COLORS.textLight }}>Please wait while we prepare your order</p>
        </div>
      </div>
    );
  }

  const uniqueCategories = categories.filter(
    (category, index, self) =>
      index === self.findIndex((c) => c.name === category.name)
  );

  return (
    <div style={{ backgroundColor: COLORS.background }}>

      {/* HEADER with Charcoal Gray */}
      <div className="sticky top-0 z-10 shadow-lg" style={{ backgroundColor: COLORS.primary, color: 'white' }}>
        <div className="container-responsive p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-5xl md:text-6xl font-bold tracking-tight flex items-center gap-3">
                <span>🍽️</span>
                <span>Our Menu</span>
              </h1>
              <p className="text-lg md:text-xl mt-1 opacity-90" style={{ color: COLORS.secondaryLight }}>
                Fresh & Delicious
              </p>
            </div>

            <div className="text-right">
              <div className="text-4xl md:text-5xl font-bold font-mono">
                {currentTime.toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
              <div className="text-base md:text-xl opacity-90" style={{ color: COLORS.secondaryLight }}>
                {currentTime.toLocaleDateString([], {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PROMOTIONS with Coral Orange */}
      {promotions.length > 0 && (
        <div className="sticky top-[124px] z-10 shadow-md" style={{ backgroundColor: COLORS.accent, color: 'white' }}>
          <div className="container-responsive p-4">
            <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
              <Badge className="whitespace-nowrap border-0" style={{ backgroundColor: 'white', color: COLORS.accent }}>
                🎉 Special Offers
              </Badge>
              {promotions.slice(0, 3).map((promo) => (
                <div key={promo.id} className="flex items-center gap-2 whitespace-nowrap bg-white/20 px-4 py-2 rounded-lg backdrop-blur-sm">
                  <span className="font-semibold">{promo.name}</span>
                  <Badge variant="secondary" className="border-0" style={{ backgroundColor: 'rgba(255,255,255,0.2)', color: 'white' }}>
                    {promo.promotion_type === "percentage"
                      ? `${promo.discount_value ?? 0}% OFF`
                      : `Rs. ${promo.discount_value ?? 0} OFF`}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MENU CONTENT */}
      <div className="container-responsive py-8">
        {uniqueCategories.map((category) => {
          const filteredItems = menuItems.filter(
            (item) => item.category_id === category.id
          );

          if (filteredItems.length === 0) return null;

          return (
            <div key={category.id} className="mb-12">

              {/* CATEGORY HEADER */}
              <div className="flex items-center gap-4 mb-6">
                <div
                  className="w-2 h-12 rounded-full"
                  style={{ backgroundColor: category.color || COLORS.secondary }}
                />
                <h2 className="text-4xl font-bold" style={{ color: COLORS.primary }}>
                  {category.name}
                </h2>
                <Badge 
                  variant="secondary" 
                  className="text-base px-4 py-1.5 border-0"
                  style={{ backgroundColor: COLORS.secondary, color: 'white' }}
                >
                  {filteredItems.length} items
                </Badge>
              </div>

              {/* ITEMS GRID */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredItems.map((item) => (
                  <Card
                    key={item.id}
                    className="overflow-hidden hover:shadow-xl transition-shadow duration-300 border border-gray-200"
                    style={{ backgroundColor: 'white' }}
                  >
                    {item.image_url ? (
                      <div className="relative h-52 overflow-hidden bg-gray-100">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                      </div>
                    ) : (
                      <div className="relative h-52 flex items-center justify-center" style={{ backgroundColor: COLORS.background }}>
                        <span className="text-7xl opacity-40">
                          {item.name.toLowerCase().includes("pizza")
                            ? "🍕"
                            : item.name.toLowerCase().includes("burger")
                            ? "🍔"
                            : item.name.toLowerCase().includes("fries")
                            ? "🍟"
                            : item.name.toLowerCase().includes("chicken")
                            ? "🍗"
                            : item.name.toLowerCase().includes("ice cream") || item.name.toLowerCase().includes("mcflurry")
                            ? "🍦"
                            : item.name.toLowerCase().includes("coke") || item.name.toLowerCase().includes("sprite")
                            ? "🥤"
                            : "🍽️"}
                        </span>
                      </div>
                    )}

                    <div className="p-5">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h3 className="text-lg font-bold" style={{ color: COLORS.primary }}>
                            {item.name}
                          </h3>
                          {item.description && (
                            <p className="text-sm mt-1 line-clamp-2" style={{ color: COLORS.textLight }}>
                              {item.description}
                            </p>
                          )}
                        </div>
                      </div>
                      
                      {item.prep_time_seconds && (
                        <div className="flex items-center gap-2 mt-2" style={{ color: COLORS.textLight }}>
                          <span className="text-xs">⏱️</span>
                          <span className="text-xs">{Math.ceil(item.prep_time_seconds / 60)} min</span>
                        </div>
                      )}
                      
                      {/* Price Section with clear visibility */}
                      <div className="mt-4 pt-4 border-t" style={{ borderColor: COLORS.border }}>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-2xl font-bold" style={{ color: COLORS.accent }}>
                              Rs. {item.base_price ?? 0}
                            </p>
                            {item.discounted_price && (
                              <p className="text-sm line-through" style={{ color: COLORS.textLight }}>
                                Rs. {item.discounted_price}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {item.is_vegetarian && (
                              <Badge 
                                className="text-xs px-2 py-1 border-0"
                                style={{ backgroundColor: COLORS.success, color: 'white' }}
                              >
                                🌱 Veg
                              </Badge>
                            )}
                            {item.is_spicy && (
                              <Badge 
                                className="text-xs px-2 py-1 border-0"
                                style={{ backgroundColor: COLORS.accent, color: 'white' }}
                              >
                                🌶️ Spicy
                              </Badge>
                            )}
                            {!item.is_vegetarian && !item.is_spicy && (
                              <Badge 
                                className="text-xs px-2 py-1 border-0"
                                style={{ backgroundColor: COLORS.secondary, color: 'white' }}
                              >
                                ★ 4.5
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          );
        })}

        {/* Show message if no menu items found */}
        {uniqueCategories.every(
          (category) => 
            menuItems.filter((item) => item.category_id === category.id).length === 0
        ) && (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-2xl" style={{ color: COLORS.textLight }}>No menu items available</p>
          </div>
        )}
      </div>

      {/* Footer with Charcoal Gray */}
      <div className="border-t" style={{ backgroundColor: COLORS.primary, borderColor: COLORS.primaryDark }}>
        <div className="container-responsive py-4">
          <div className="text-center text-white/70 text-sm">
            <p>© {new Date().getFullYear()} Restaurant - All Rights Reserved</p>
            <p className="mt-1 opacity-60">Fresh & Delicious Food</p>
          </div>
        </div>
      </div>

      <LiveChat senderType="customer" />
    </div>
  );
}