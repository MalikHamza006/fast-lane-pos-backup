import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle, Clock, Coffee, Utensils, Package, ShoppingBag, 
  Moon, Star, Sparkles, Truck, ChefHat, Timer, 
  Award, Bell, Gift, Flame, Crown, Zap, 
  TrendingUp, Users, Heart, Music, Sun, Cloud,
  Store, Car, UtensilsCrossed, AlertCircle, Send
} from "lucide-react";
import { LiveChat } from "@/components/chat/LiveChat";

// Menu data for the bot
const MENU_DATA = {
  items: [
    { name: "Margherita Pizza", price: 14.99, category: "pizza" },
    { name: "Pepperoni Pizza", price: 16.99, category: "pizza" },
    { name: "Classic Burger", price: 12.99, category: "burgers" },
    { name: "Cheese Burger", price: 13.99, category: "burgers" },
    { name: "Caesar Salad", price: 9.99, category: "salads" },
    { name: "Greek Salad", price: 10.99, category: "salads" },
    { name: "Spaghetti Carbonara", price: 15.99, category: "pasta" },
    { name: "Fettuccine Alfredo", price: 14.99, category: "pasta" },
    { name: "Chicken Wings", price: 11.99, category: "appetizers" },
    { name: "Mozzarella Sticks", price: 8.99, category: "appetizers" },
  ],
  combos: [
    { name: "Family Feast", price: 39.99, items: ["Pizza", "Wings", "Salad"] },
    { name: "Date Night Special", price: 29.99, items: ["Pasta", "Salad", "Drinks"] },
  ],
  hours: "Mon-Sun: 11:00 AM - 10:00 PM",
  delivery: "Free delivery on orders over $30",
  contact: "Call us at (555) 123-4567",
};

// Bot response logic
const getBotResponse = (message: string): string => {
  const msg = message.toLowerCase();
  
  if (msg.includes("menu") || msg.includes("food") || msg.includes("item")) {
    const items = MENU_DATA.items.map(i => `${i.name} ($${i.price})`).join(", ");
    return `Here's our menu: ${items}. We also have combos like ${MENU_DATA.combos.map(c => `${c.name} ($${c.price})`).join(", ")}`;
  }
  
  if (msg.includes("price") || msg.includes("cost") || msg.includes("how much")) {
    return `Our prices range from $8.99 to $16.99 for individual items. Combos start at $29.99. ${MENU_DATA.delivery}`;
  }
  
  if (msg.includes("hour") || msg.includes("open") || msg.includes("time")) {
    return `We're open ${MENU_DATA.hours}. Come visit us!`;
  }
  
  if (msg.includes("delivery") || msg.includes("shipping") || msg.includes("ship")) {
    return MENU_DATA.delivery;
  }
  
  if (msg.includes("contact") || msg.includes("phone") || msg.includes("call")) {
    return MENU_DATA.contact;
  }
  
  if (msg.includes("pizza")) {
    return "We have Margherita ($14.99) and Pepperoni ($16.99) pizzas. Both are made with fresh ingredients!";
  }
  if (msg.includes("burger")) {
    return "Classic Burger ($12.99) and Cheese Burger ($13.99). Served with fries!";
  }
  if (msg.includes("pasta")) {
    return "Spaghetti Carbonara ($15.99) and Fettuccine Alfredo ($14.99). Both are customer favorites!";
  }
  if (msg.includes("salad")) {
    return "Caesar Salad ($9.99) and Greek Salad ($10.99). Fresh and healthy options!";
  }
  
  if (msg.includes("combo") || msg.includes("deal") || msg.includes("special")) {
    return `Try our ${MENU_DATA.combos[0].name} ($${MENU_DATA.combos[0].price}) or ${MENU_DATA.combos[1].name} ($${MENU_DATA.combos[1].price})!`;
  }
  
  if (msg.includes("hello") || msg.includes("hi") || msg.includes("hey")) {
    return "Hello! Welcome to our restaurant. How can I help you today? Feel free to ask about our menu, prices, hours, or delivery!";
  }
  
  if (msg.includes("thank") || msg.includes("thanks")) {
    return "You're welcome! Enjoy your meal! 🍽️";
  }
  
  return "Thank you for your message! I can help you with menu items, prices, hours, delivery, or combos. What would you like to know?";
};

export default function CustomerDisplay() {
  const queryClient = useQueryClient();
  const [botResponses, setBotResponses] = useState<Record<string, string>>({});

  const { data: orders = [] } = useQuery({
    queryKey: ["customer-display"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          order_number,
          order_type,
          status,
          created_at,
          order_items(
            id,
            quantity,
            menu_items(name),
            combos(name)
          )
        `)
        .in("status", ["preparing", "ready"])
        .order("created_at", { ascending: false })
        .limit(15);

      if (error) throw error;
      return data || [];
    },
    refetchInterval: 5000,
  });

  useEffect(() => {
    const channel = supabase
      .channel("customer-display")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        () => queryClient.invalidateQueries({ queryKey: ["customer-display"] })
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const preparingOrders = useMemo(
    () => orders.filter((o: any) => o.status === "preparing"),
    [orders]
  );

  const readyOrders = useMemo(
    () => orders.filter((o: any) => o.status === "ready"),
    [orders]
  );

  const getOrderItemsCount = (order: any) =>
    order.order_items?.reduce((sum: number, i: any) => sum + i.quantity, 0) || 0;

  const handleBotMessage = (message: string) => {
    const response = getBotResponse(message);
    setBotResponses(prev => ({
      ...prev,
      [Date.now().toString()]: response
    }));
  };

  // Helper function to get item names with quantities
  const getOrderItemNamesWithQuantity = (order: any) => {
    if (!order.order_items || order.order_items.length === 0) return [];
    
    return order.order_items.map((item: any) => {
      let name = "Unknown Item";
      if (item.menu_items && item.menu_items.length > 0) {
        name = item.menu_items[0].name;
      } else if (item.combos && item.combos.length > 0) {
        name = item.combos[0].name;
      } else if (item.name) {
        name = item.name;
      }
      return `${item.quantity}x ${name}`;
    });
  };

  // Get order type icon
  const getOrderTypeIcon = (type: string) => {
    switch(type) {
      case 'dine_in':
        return <UtensilsCrossed size={14} className="text-[#64748b]" />;
      case 'takeaway':
        return <Store size={14} className="text-[#64748b]" />;
      case 'delivery':
        return <Car size={14} className="text-[#64748b]" />;
      default:
        return <Package size={14} className="text-[#64748b]" />;
    }
  };

  // Get order type label
  const getOrderTypeLabel = (type: string) => {
    switch(type) {
      case 'dine_in':
        return 'Dine In';
      case 'takeaway':
        return 'Takeaway';
      case 'delivery':
        return 'Delivery';
      default:
        return type.replace("_", " ");
    }
  };

  // Format time
  const formatTime = (date: string) => {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Get relative time with urgency
  const getRelativeTimeWithUrgency = (date: string) => {
    const now = new Date();
    const orderDate = new Date(date);
    const diffMinutes = Math.floor((now.getTime() - orderDate.getTime()) / 60000);
    
    let urgency = 'normal';
    if (diffMinutes > 15) urgency = 'urgent';
    if (diffMinutes > 30) urgency = 'critical';
    
    let timeText = '';
    if (diffMinutes < 1) timeText = 'Just now';
    else if (diffMinutes < 60) timeText = `${diffMinutes}m ago`;
    else timeText = `${Math.floor(diffMinutes / 60)}h ${diffMinutes % 60}m ago`;
    
    return { text: timeText, urgency };
  };

  // Enhanced Order Card Component
  const OrderCard = ({ order, type, color, icon, badgeText, bgGradient, borderColor }: any) => {
    const itemNames = getOrderItemNamesWithQuantity(order);
    const itemsDisplay = itemNames.length > 0 ? itemNames.slice(0, 2).join(", ") : "Order items";
    const hasMoreItems = itemNames.length > 2;
    const timeInfo = getRelativeTimeWithUrgency(order.created_at);
    const isUrgent = timeInfo.urgency === 'urgent' || timeInfo.urgency === 'critical';
    const isCritical = timeInfo.urgency === 'critical';

    // Nordic color scheme
    const statusColors = {
      preparing: {
        badge: 'bg-[#FEF3C7] text-[#C2410C] border-[#FDE68A]',
        urgent: 'bg-orange-100 text-orange-700 border-orange-200',
        critical: 'bg-red-100 text-red-700 border-red-200',
        dot: 'bg-[#C2410C]',
        text: 'text-[#C2410C]',
      },
      ready: {
        badge: 'bg-[#D1FAE5] text-[#15803D] border-[#A7F3D0]',
        urgent: 'bg-orange-100 text-orange-700 border-orange-200',
        critical: 'bg-red-100 text-red-700 border-red-200',
        dot: 'bg-[#15803D]',
        text: 'text-[#15803D]',
      }
    };

    const colors = statusColors[type as keyof typeof statusColors];

    return (
      <Card
        className={`p-5 ${bgGradient} border-l-4 ${borderColor} hover:shadow-xl transition-all duration-300 group min-h-[140px] flex flex-col justify-between relative overflow-hidden`}
      >
        {/* Urgency indicator */}
        {isUrgent && type === 'preparing' && (
          <div className={`absolute top-0 right-0 w-1 h-full ${isCritical ? 'bg-red-500' : 'bg-[#C2410C]'} animate-pulse`}></div>
        )}

        {/* Decorative background element */}
        <div className="absolute -right-8 -bottom-8 opacity-5 group-hover:opacity-10 transition-opacity duration-300">
          {type === 'preparing' && <Flame size={80} className="text-[#C2410C]" />}
          {type === 'ready' && <Award size={80} className="text-[#15803D]" />}
        </div>

        <div className="flex justify-between items-start relative z-10">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className={`text-2xl font-bold ${color} group-hover:scale-105 transition-transform`}>
                #{order.order_number}
              </h3>
              <Badge className={`${colors.badge} text-xs font-medium`}>
                {icon}
                {badgeText}
              </Badge>
              {isUrgent && type === 'preparing' && (
                <Badge className={`${isCritical ? colors.critical : colors.urgent} text-[10px] animate-pulse`}>
                  <AlertCircle size={10} className="mr-1" />
                  {isCritical ? 'Critical Delay' : 'Delayed'}
                </Badge>
              )}
            </div>
            
            {/* Items Display - Now with quantities */}
            <div className="mt-2">
              <p className="text-sm text-[#1E293B] font-medium truncate" title={itemsDisplay}>
                {itemsDisplay}
                {hasMoreItems && <span className="text-[#64748b] text-xs ml-1">+{itemNames.length - 2} more</span>}
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[#64748b] text-xs">
                  {getOrderItemsCount(order)} items
                </span>
                <span className="w-1 h-1 rounded-full bg-[#E2E8F0]"></span>
                <span className="text-[#64748b] text-xs capitalize flex items-center gap-1">
                  {getOrderTypeIcon(order.order_type)}
                  {getOrderTypeLabel(order.order_type)}
                </span>
              </div>
            </div>
            
            {/* Status Indicators */}
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              {type === 'preparing' && (
                <>
                  <div className={`flex items-center text-xs ${isUrgent ? (isCritical ? 'text-red-600' : 'text-[#C2410C]') : 'text-[#C2410C]'}`}>
                    <Timer size={12} className="mr-1" />
                    <span className="font-medium">Being prepared</span>
                  </div>
                  <div className="flex gap-1">
                    <div className={`w-1.5 h-1.5 rounded-full ${isUrgent ? (isCritical ? 'bg-red-500' : 'bg-[#C2410C]') : 'bg-[#C2410C]'} animate-bounce`} style={{ animationDelay: '0s' }}></div>
                    <div className={`w-1.5 h-1.5 rounded-full ${isUrgent ? (isCritical ? 'bg-red-500' : 'bg-[#C2410C]') : 'bg-[#C2410C]'} animate-bounce`} style={{ animationDelay: '0.2s' }}></div>
                    <div className={`w-1.5 h-1.5 rounded-full ${isUrgent ? (isCritical ? 'bg-red-500' : 'bg-[#C2410C]') : 'bg-[#C2410C]'} animate-bounce`} style={{ animationDelay: '0.4s' }}></div>
                  </div>
                  <span className={`text-[10px] ${isUrgent ? (isCritical ? 'text-red-600 font-medium' : 'text-[#C2410C] font-medium') : 'text-[#64748b]'}`}>
                    {timeInfo.text}
                  </span>
                </>
              )}
              
              {type === 'ready' && (
                <>
                  <div className="flex items-center text-[#15803D] font-medium text-sm">
                    <CheckCircle size={14} className="mr-1.5" />
                    Ready for pickup
                  </div>
                  <Badge className="bg-[#D1FAE5] text-[#15803D] border-[#A7F3D0] text-[10px] animate-pulse">
                    <Bell size={10} className="mr-1" />
                    Ready Now
                  </Badge>
                  <span className="text-[10px] text-[#64748b]">
                    {timeInfo.text}
                  </span>
                </>
              )}
            </div>
          </div>
          
          {/* Side Icon */}
          <div className="flex-shrink-0 ml-2">
            {type === 'preparing' && (
              <div className="animate-pulse">
                <ChefHat size={20} className="text-[#C2410C] opacity-60" />
              </div>
            )}
            {type === 'ready' && (
              <div className="animate-bounce">
                <Gift size={20} className="text-[#15803D] opacity-60" />
              </div>
            )}
          </div>
        </div>
        
        {/* Time indicator */}
        <div className="absolute top-3 right-3 text-[10px] text-[#94A3B8]">
          {formatTime(order.created_at)}
        </div>
      </Card>
    );
  };

  // Enhanced Empty State Component
  const EmptyState = ({ icon, title, subtitle, actionText }: any) => (
    <Card className="p-8 text-center bg-white/60 border-2 border-dashed border-[#E2E8F0] h-[140px] flex items-center justify-center group hover:border-[#4338CA]/30 transition-all duration-300 hover:bg-white/80">
      <div className="text-[#94A3B8] group-hover:text-[#64748b] transition-colors duration-300">
        <div className="flex items-center justify-center gap-2 mb-2">
          <div className="opacity-40 group-hover:opacity-60 transition-opacity duration-300">
            {icon}
          </div>
          <p className="text-sm font-medium">{title}</p>
        </div>
        <p className="text-xs text-[#94A3B8]">{subtitle}</p>
        {actionText && (
          <p className="text-[10px] text-[#94A3B8] mt-1 font-light">{actionText}</p>
        )}
      </div>
    </Card>
  );

  // Column Header Component
  const ColumnHeader = ({ icon, bgColor, iconColor, title, count, subtitle, trend }: any) => (
    <div className="flex items-center justify-between mb-4 flex-shrink-0">
      <div className="flex items-center gap-3">
        <div className={`p-2.5 rounded-xl ${bgColor} shadow-sm group-hover:scale-105 transition-transform duration-200`}>
          <div className={iconColor}>{icon}</div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-[#1E293B] flex items-center gap-2">
            {title}
            <Badge className="bg-[#F1F5F9] text-[#64748b] border-none text-xs font-medium">
              {count}
            </Badge>
            {trend && (
              <TrendingUp size={16} className="text-[#15803D]" />
            )}
          </h2>
          <p className="text-xs text-[#64748b] font-light flex items-center gap-1">
            {subtitle}
            {count > 0 && (
              <span className="w-1 h-1 rounded-full bg-[#15803D] inline-block animate-pulse"></span>
            )}
          </p>
        </div>
      </div>
      {count > 0 && (
        <div className="text-xs text-[#64748b] font-light">
          {count} active
        </div>
      )}
    </div>
  );

  return (
    <div className="h-screen w-screen bg-[#F0F4F8] overflow-hidden flex flex-col relative">
      
      {/* HEADER */}
      <div className="flex-shrink-0 text-center py-5 bg-white/80 backdrop-blur-sm border-b border-[#E2E8F0] shadow-sm">
        <div className="flex items-center justify-center gap-3">
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-[#1E293B] to-[#4338CA] rounded-full blur opacity-20 animate-pulse"></div>
            <div className="relative z-10 p-2 bg-white/50 rounded-full backdrop-blur-sm">
              <ShoppingBag className="text-[#1E293B]" size={24} />
            </div>
          </div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-[#1E293B] to-[#4338CA] bg-clip-text text-transparent tracking-tight">
            Order Status
          </h1>
          <div className="relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-[#4338CA] to-[#1E293B] rounded-full blur opacity-20 animate-pulse"></div>
            <div className="relative z-10 p-2 bg-white/50 rounded-full backdrop-blur-sm">
              <ShoppingBag className="text-[#1E293B]" size={24} />
            </div>
          </div>
        </div>
        <div className="flex items-center justify-center gap-3 mt-1">
          <p className="text-[#64748b] text-base font-light tracking-wide">
            Live Kitchen Updates
          </p>
          <span className="flex items-center gap-1">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#15803D] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#15803D]"></span>
            </span>
            <span className="text-xs text-[#15803D] font-medium">Live</span>
          </span>
          <span className="w-px h-4 bg-[#E2E8F0]"></span>
          <span className="text-xs text-[#64748b] flex items-center gap-1">
            <Users size={12} />
            {orders.length} orders
          </span>
        </div>
      </div>

      {/* MAIN CONTENT - 2 Columns */}
      <div className="flex-1 overflow-hidden p-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-full">
          
          {/* PREPARING */}
          <div className="flex flex-col h-full group">
            <ColumnHeader
              icon={<Clock size={18} />}
              bgColor="bg-[#FEF3C7]"
              iconColor="text-[#C2410C]"
              title="Preparing"
              count={preparingOrders.length}
              subtitle="In the kitchen"
              trend={preparingOrders.length > 0}
            />

            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {preparingOrders.length > 0 ? (
                preparingOrders.map((order: any) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    type="preparing"
                    color="text-[#1E293B] group-hover:text-[#C2410C]"
                    icon={<ChefHat size={10} className="mr-1" />}
                    badgeText="Cooking"
                    bgGradient="bg-gradient-to-br from-white to-[#FFF7ED]"
                    borderColor="border-l-[#C2410C]"
                  />
                ))
              ) : (
                <EmptyState
                  icon={<Coffee size={32} />}
                  title="No orders in progress"
                  subtitle="Orders will appear here when they start cooking"
                  actionText="Waiting for new orders..."
                />
              )}
            </div>
          </div>

          {/* READY */}
          <div className="flex flex-col h-full group">
            <ColumnHeader
              icon={<CheckCircle size={18} />}
              bgColor="bg-[#D1FAE5]"
              iconColor="text-[#15803D]"
              title="Ready"
              count={readyOrders.length}
              subtitle="Awaiting pickup"
              trend={readyOrders.length > 0}
            />

            <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
              {readyOrders.length > 0 ? (
                readyOrders.map((order: any) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    type="ready"
                    color="text-[#15803D] group-hover:text-[#166534]"
                    icon={<Bell size={10} className="mr-1" />}
                    badgeText="Ready"
                    bgGradient="bg-gradient-to-br from-white to-[#F0FDF4]"
                    borderColor="border-l-[#15803D]"
                  />
                ))
              ) : (
                <EmptyState
                  icon={<Utensils size={32} />}
                  title="No ready orders"
                  subtitle="Completed orders will appear here"
                  actionText="Check back soon!"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CLEAN SCROLLING TICKER - Fixed Full Width */}
      {readyOrders.length > 0 && (
        <div className="flex-shrink-0 w-full bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#15803D] text-white py-2.5 overflow-hidden border-t border-[#15803D]/20 shadow-lg">
          <div className="inline-flex whitespace-nowrap animate-marquee">
            <span className="font-bold mx-4 flex items-center gap-2">
              <Bell size={14} className="animate-bounce" />
              READY FOR PICKUP
            </span>
            {readyOrders.map((o: any) => (
              <span key={o.id} className="mx-3 flex items-center gap-2">
                <span className="font-bold">#{o.order_number}</span>
                <span className="text-[#A7F3D0] text-lg">✦</span>
              </span>
            ))}
            <span className="font-bold mx-4 flex items-center gap-2">
              <Bell size={14} className="animate-bounce" />
              READY FOR PICKUP
            </span>
            {readyOrders.map((o: any) => (
              <span key={`dup-${o.id}`} className="mx-3 flex items-center gap-2">
                <span className="font-bold">#{o.order_number}</span>
                <span className="text-[#A7F3D0] text-lg">✦</span>
              </span>
            ))}
            {/* Duplicate for seamless loop */}
            <span className="font-bold mx-4 flex items-center gap-2">
              <Bell size={14} className="animate-bounce" />
              READY FOR PICKUP
            </span>
            {readyOrders.map((o: any) => (
              <span key={`dup2-${o.id}`} className="mx-3 flex items-center gap-2">
                <span className="font-bold">#{o.order_number}</span>
                <span className="text-[#A7F3D0] text-lg">✦</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* ANIMATED GREEN LINE - Full Width */}
      <div className="flex-shrink-0 h-1 bg-gradient-to-r from-transparent via-[#15803D] to-transparent relative overflow-hidden w-full">
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#22C55E] to-transparent animate-shimmer"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#15803D] to-transparent">
          <div className="absolute top-0 left-0 w-full h-full animate-slide">
            <div className="w-32 h-full bg-gradient-to-r from-transparent via-[#4ADE80] to-transparent opacity-70"></div>
          </div>
        </div>
      </div>

      

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #E8EEF2;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #CBD5E1;
          border-radius: 3px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94A3B8;
        }
        
        /* Fixed Marquee Animation */
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        
        .animate-marquee {
          animation: marquee 25s linear infinite;
        }
        
        /* Animated shimmer line */
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        @keyframes slide {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
        
        .animate-shimmer {
          animation: shimmer 3s ease-in-out infinite;
        }
        
        .animate-slide {
          animation: slide 2s linear infinite;
        }
      `}</style>
    </div>
  );
}