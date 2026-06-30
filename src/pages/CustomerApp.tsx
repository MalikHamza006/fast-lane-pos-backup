import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShoppingCart, Plus, Minus, Star, Clock, Calendar, UtensilsCrossed, Coffee, Pizza, Beef } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { LiveChat } from "@/components/chat/LiveChat";

export default function CustomerApp() {
  const { toast } = useToast();
  const [cart, setCart] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Fetch categories
  const { data: categories = [], isLoading: catLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch menu items
  const { data: menuItems = [], isLoading: menuLoading } = useQuery({
    queryKey: ["menu-items"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("menu_items")
        .select("*")
        .eq("active", true)
        .order("display_order");
      if (error) throw error;
      return data || [];
    },
  });

  // Fetch promotions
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
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="text-6xl mb-4">🍽️</div>
          <p className="text-2xl font-semibold text-foreground">Loading Menu...</p>
          <p className="text-muted-foreground mt-2">Please wait while we prepare your order</p>
        </div>
      </div>
    );
  }

  // Get unique categories for display
  const uniqueCategories = categories.filter(
    (category, index, self) =>
      index === self.findIndex((c) => c.id === category.id)
  );

  // Filter items by search
  const filteredItems = searchQuery
    ? menuItems.filter((item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : menuItems;

  const addToCart = (item: any) => {
    const existing = cart.find((c) => c.id === item.id);
    if (existing) {
      setCart(cart.map((c) => (c.id === item.id ? { ...c, quantity: c.quantity + 1 } : c)));
    } else {
      setCart([...cart, { ...item, quantity: 1 }]);
    }
    toast({ 
      title: "Added to cart", 
      description: `${item.name} added successfully`,
      className: "bg-primary text-primary-foreground border-primary" 
    });
  };

  const removeFromCart = (itemId: string) => {
    const existing = cart.find((c) => c.id === itemId);
    if (existing && existing.quantity > 1) {
      setCart(cart.map((c) => (c.id === itemId ? { ...c, quantity: c.quantity - 1 } : c)));
    } else {
      setCart(cart.filter((c) => c.id !== itemId));
    }
  };

  const total = cart.reduce((sum, item) => sum + (item.price || item.base_price) * item.quantity, 0);

  const getCategoryIcon = (categoryName: string) => {
    const icons: Record<string, any> = {
      'Beverages': Coffee,
      'Drinks': Coffee,
      'Pizza': Pizza,
      'Burgers': Beef,
      'Food': UtensilsCrossed,
      'Main Course': UtensilsCrossed,
    };
    return icons[categoryName] || UtensilsCrossed;
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-primary text-primary-foreground p-4 shadow-lg">
        <div className="container-responsive">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">🍽️ Restaurant Menu</h1>
              <p className="text-sm opacity-90 mt-1">Fresh & Delicious</p>
            </div>
            
            <div className="flex items-center gap-6">
              <div className="hidden md:flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  <span className="font-semibold text-xl">
                    {currentTime.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm opacity-90">
                  <Calendar className="h-4 w-4" />
                  <span>
                    {currentTime.toLocaleDateString([], {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
              <Badge variant="secondary" className="bg-primary-foreground/20 text-primary-foreground">
                {menuItems.length} Items
              </Badge>
            </div>
          </div>
          
          <Input
            placeholder="🔍 Search menu..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="mt-4 bg-primary-foreground/10 text-primary-foreground placeholder:text-primary-foreground/60 border-primary-foreground/20 focus:ring-2 focus:ring-secondary"
          />
        </div>
      </div>

      {/* Promotions */}
      {promotions.length > 0 && (
        <div className="bg-gradient-to-r from-accent to-accent/80 text-accent-foreground p-4 shadow-md">
          <div className="container-responsive">
            <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
              <Badge className="bg-accent-foreground/20 text-accent-foreground whitespace-nowrap">
                🎉 Special Offers
              </Badge>
              {promotions.slice(0, 3).map((promo) => (
                <div key={promo.id} className="flex items-center gap-2 whitespace-nowrap">
                  <span className="font-semibold">{promo.name}</span>
                  <Badge variant="secondary" className="bg-accent-foreground/20 text-accent-foreground">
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

      {/* Cart Summary */}
      {cart.length > 0 && (
        <div className="sticky top-[140px] z-10 bg-secondary text-secondary-foreground p-4 shadow-md border-b border-secondary-foreground/10">
          <div className="container-responsive">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-secondary-foreground/10 p-2 rounded-full">
                  <ShoppingCart className="h-5 w-5" />
                </div>
                <div>
                  <span className="font-semibold">{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span>
                  <span className="text-sm opacity-80 ml-2">({cart.length} unique)</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-xl font-bold">Rs. {total.toFixed(2)}</span>
                <Badge variant="secondary" className="bg-secondary-foreground/20 text-secondary-foreground">
                  {cart.length} items
                </Badge>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Menu Items */}
      <ScrollArea className={`h-[calc(100vh-${cart.length > 0 ? '280px' : '180px'})]`}>
        <div className="container-responsive py-6">
          {filteredItems.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="text-xl font-semibold text-foreground">No items found</h3>
              <p className="text-muted-foreground mt-2">Try adjusting your search</p>
            </div>
          ) : searchQuery ? (
            // Show filtered items in grid
            <div className="grid-responsive">
              {filteredItems.map((item) => (
                <MenuItemCard 
                  key={item.id} 
                  item={item} 
                  category={categories.find(c => c.id === item.category_id)}
                  onAddToCart={addToCart}
                />
              ))}
            </div>
          ) : (
            // Show items by category
            uniqueCategories.map((category) => {
              const categoryItems = menuItems.filter(
                (item) => item.category_id === category.id
              );
              
              if (categoryItems.length === 0) return null;
              
              return (
                <div key={category.id} className="mb-12">
                  <div className="flex items-center gap-4 mb-6">
                    <div
                      className="w-2 h-10 rounded-full"
                      style={{ backgroundColor: category.color || "#3059eb" }}
                    />
                    <h2 className="text-3xl font-bold text-foreground">
                      {category.name}
                    </h2>
                    <Badge variant="secondary" className="bg-muted text-foreground">
                      {categoryItems.length} items
                    </Badge>
                  </div>
                  
                  <div className="grid-responsive">
                    {categoryItems.map((item) => (
                      <MenuItemCard 
                        key={item.id} 
                        item={item} 
                        category={category}
                        onAddToCart={addToCart}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      {/* Cart Details - Fixed bottom */}
      {cart.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border/50 shadow-2xl">
          <div className="container-responsive py-4">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1">
                <div className="flex items-center justify-between md:justify-start md:gap-8">
                  <span className="font-semibold text-foreground">Your Order</span>
                  <Badge variant="secondary" className="bg-muted text-foreground">
                    {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                  </Badge>
                </div>
              </div>
              
              <ScrollArea className="flex-1 max-h-32">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pr-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between bg-muted/30 p-2 rounded-lg">
                      <span className="text-sm font-medium text-foreground truncate flex-1">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1 ml-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeFromCart(item.id)}
                          className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-6 text-center text-sm font-semibold text-foreground">
                          {item.quantity}
                        </span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => addToCart(item)}
                          className="h-7 w-7 p-0 hover:bg-primary/10 hover:text-primary"
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <div className="flex items-center gap-4 md:flex-shrink-0">
                <div className="text-right">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <p className="text-2xl font-bold text-primary">Rs. {total.toFixed(2)}</p>
                </div>
                <Button 
                  className="bg-secondary hover:bg-secondary/90 text-secondary-foreground shadow-lg hover:shadow-xl transition-all duration-300 px-8"
                  size="lg"
                >
                  Place Order
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Chat Support */}
      <LiveChat senderType="customer" />
    </div>
  );
}

// Menu Item Card Component
function MenuItemCard({ item, category, onAddToCart }: any) {
  const CategoryIcon = category?.name ? 
    (category.name.includes('Beverage') || category.name.includes('Drink') ? Coffee :
     category.name.includes('Pizza') ? Pizza :
     category.name.includes('Burger') ? Beef : UtensilsCrossed) 
    : UtensilsCrossed;

  return (
    <Card className="overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-[1.02] border-border/50 bg-card">
      {item.image_url ? (
        <div className="relative h-48 overflow-hidden">
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
          />
          {category && (
            <Badge 
              className="absolute top-3 right-3 shadow-lg"
              style={{ backgroundColor: category.color || "#3059eb" }}
            >
              <CategoryIcon className="h-3 w-3 mr-1" />
              {category.name}
            </Badge>
          )}
        </div>
      ) : (
        <div className="relative h-48 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
          <span className="text-6xl">
            {item.name.toLowerCase().includes("pizza") ? "🍕" :
             item.name.toLowerCase().includes("burger") ? "🍔" :
             item.name.toLowerCase().includes("coffee") ? "☕" :
             item.name.toLowerCase().includes("tea") ? "🍵" : "🍽️"}
          </span>
          {category && (
            <Badge 
              className="absolute top-3 right-3 shadow-lg"
              style={{ backgroundColor: category.color || "#3059eb" }}
            >
              {category.name}
            </Badge>
          )}
        </div>
      )}
      
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1">
            <h3 className="font-semibold text-lg text-foreground line-clamp-1">
              {item.name}
            </h3>
            {item.description && (
              <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                {item.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 text-warning ml-2">
            <Star className="h-4 w-4 fill-current" />
            <span className="text-sm font-medium">4.5</span>
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-border/50">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-2xl font-bold text-primary">
                Rs. {(item.price || item.base_price || 0).toFixed(2)}
              </span>
              {item.discounted_price && (
                <span className="text-sm text-muted-foreground line-through ml-2">
                  Rs. {item.discounted_price.toFixed(2)}
                </span>
              )}
            </div>
            <Button 
              onClick={() => onAddToCart(item)} 
              size="lg"
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300"
            >
              <Plus className="h-5 w-5 mr-2" />
              Add
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}