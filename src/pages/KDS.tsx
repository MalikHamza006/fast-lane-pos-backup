import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  CheckCircle2, 
  Clock, 
  Flame, 
  LogOut, 
  Loader2,
  Store,
  Timer,
  Coffee,
  Sparkles,
  Package,
  AlertCircle,
  ChevronDown,
  Utensils,
  Bell,
  ChefHat,
  Zap,
  CircleCheck,
  SquareCheckBig,
  ListOrdered
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/* ---------------- TYPES ---------------- */

interface OrderItem {
  id: string;
  quantity: number;
  kds_status: string;
  special_instructions: string | null;
  menu_items?: { name: string } | null;
  combos?: { name: string } | null;
}

interface Order {
  id: string;
  order_number: number;
  order_type: string;
  status: "pending" | "preparing" | "ready";
  created_at: string;
  kds_started_at?: string | null;
  pos_status?: string;
  payment_status?: string;
  customer_name?: string;
  table_number?: string;
  table_id?: string;
}

/* ---------------- COMPONENT ---------------- */

const KDS = () => {
  const { signOut } = useAuth();
  const queryClient = useQueryClient();

  const [selectedBranch, setSelectedBranch] = useState("all");
  const [isBranchOpen, setIsBranchOpen] = useState(false);

  /* ---------------- BRANCHES ---------------- */

  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("branches")
        .select("id, branch_name")
        .eq("active", true);

      if (error) throw error;
      return data || [];
    },
  });

  /* ---------------- FETCH ORDER DETAILS ---------------- */

  const fetchOrderDetails = async (orderId: string) => {
    try {
      console.log("Fetching order details for ID:", orderId);
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('id', orderId);
      
      if (error) {
        console.error("Error fetching order:", error);
        return null;
      }
      
      console.log("Order data:", data);
      return data?.[0] || null;
    } catch (error) {
      console.error("Exception fetching order:", error);
      return null;
    }
  };

  /* ---------------- FETCH ORDER BY NUMBER ---------------- */

  const fetchOrderByNumber = async (orderNumber: number) => {
    try {
      console.log("Fetching order by number:", orderNumber);
      
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('order_number', orderNumber);
      
      if (error) {
        console.error("Error fetching order by number:", error);
        return null;
      }
      
      console.log("Order data by number:", data);
      return data?.[0] || null;
    } catch (error) {
      console.error("Exception fetching order by number:", error);
      return null;
    }
  };

  /* ---------------- ORDERS ---------------- */

  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ["kds_orders", selectedBranch],
    queryFn: async () => {
      try {
        let query = supabase
          .from("orders")
          .select(`
            id,
            order_number,
            order_type,
            status,
            created_at,
            kds_started_at,
            branch_id,
            pos_status,
            payment_status,
            customer_name,
            table_number,
            table_id
          `)
          .in("status", ["pending", "preparing", "ready"])
          .eq("pos_status", "verified")
          .order("created_at", { ascending: false });

        if (selectedBranch !== "all") {
          query = query.eq("branch_id", selectedBranch);
        }

        const { data: ordersData, error: ordersError } = await query;
        
        if (ordersError) throw ordersError;
        if (!ordersData || ordersData.length === 0) return [];

        const branchIds = ordersData.map(o => o.branch_id).filter(Boolean);
        let branchesMap: Record<string, string> = {};
        
        if (branchIds.length > 0) {
          const { data: branchesData } = await supabase
            .from("branches")
            .select("id, branch_name")
            .in("id", branchIds);

          if (branchesData) {
            branchesMap = branchesData.reduce((acc, branch) => {
              acc[branch.id] = branch.branch_name;
              return acc;
            }, {} as Record<string, string>);
          }
        }

        const ordersWithItems = await Promise.all(
          ordersData.map(async (order) => {
            const { data: itemsData } = await supabase
              .from("order_items")
              .select(`
                id,
                quantity,
                kds_status,
                special_instructions,
                menu_items (name),
                combos (name)
              `)
              .eq("order_id", order.id);

            return {
              ...order,
              branches: { branch_name: branchesMap[order.branch_id] || "Unknown" },
              order_items: itemsData || []
            };
          })
        );

        return ordersWithItems as Order[];
      } catch (error) {
        console.error("Error in KDS query:", error);
        throw error;
      }
    },
    refetchInterval: 4000,
  });

  /* ---------------- REALTIME ---------------- */

  useEffect(() => {
    const channel = supabase
      .channel("kds-realtime")
      .on('broadcast', { event: 'order-verified' }, (payload) => {
        console.log('📦 Verified order received in KDS:', payload);
        queryClient.invalidateQueries({ queryKey: ['kds_orders'] });
        toast.info('New order received from POS! 🍽️', {
          icon: <Bell className="w-4 h-4 text-blue-500" />,
          duration: 4000,
        });
      })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "orders" },
        (payload) => {
          console.log('📝 Orders table changed:', payload);
          queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "order_items" },
        (payload) => {
          console.log('📝 Order items table changed:', payload);
          queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
        }
      )
      .subscribe((status) => {
        console.log('📡 KDS Realtime subscription status:', status);
      });

    return () => {
      console.log('🔌 Cleaning up KDS realtime subscription');
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  /* ---------------- HELPERS ---------------- */

  const getElapsed = (start: string) => {
    try {
      const diff = Math.floor((Date.now() - new Date(start).getTime()) / 1000);
      const m = Math.floor(diff / 60);
      const s = diff % 60;
      return `${m}m ${s}s`;
    } catch {
      return "0m 0s";
    }
  };

  const getTimeStatus = (start: string) => {
    try {
      const elapsed = (Date.now() - new Date(start).getTime()) / 1000;
      if (elapsed > 300) return { 
        color: "text-red-600", 
        bg: "bg-red-100", 
        border: "border-red-400",
        pulse: true,
        label: "Urgent"
      };
      if (elapsed > 180) return { 
        color: "text-yellow-600", 
        bg: "bg-yellow-100", 
        border: "border-yellow-400",
        pulse: false,
        label: "In Progress"
      };
      return { 
        color: "text-green-600", 
        bg: "bg-green-100", 
        border: "border-green-400",
        pulse: false,
        label: "On Track"
      };
    } catch {
      return { 
        color: "text-green-600", 
        bg: "bg-green-100", 
        border: "border-green-400",
        pulse: false,
        label: "On Track"
      };
    }
  };

  const getOrderTypeIcon = (type: string) => {
    switch(type.toLowerCase()) {
      case 'dine_in':
      case 'dine-in': 
        return <Utensils className="w-3 h-3" />;
      case 'takeaway': 
        return <Package className="w-3 h-3" />;
      case 'drive_thru':
        return <Store className="w-3 h-3" />;
      case 'delivery': 
        return <Store className="w-3 h-3" />;
      default: 
        return <Utensils className="w-3 h-3" />;
    }
  };

  const formatOrderType = (type: string) => {
    const map: Record<string, string> = {
      'dine_in': 'Dine In',
      'dine-in': 'Dine In',
      'takeaway': 'Takeaway',
      'drive_thru': 'Drive Thru',
      'delivery': 'Delivery'
    };
    return map[type] || type;
  };

  /* ---------------- ACTIONS ---------------- */

  const startPreparing = async (id: string) => {
    try {
      const order = await fetchOrderDetails(id);
      if (!order) {
        toast.error("Order not found");
        return;
      }

      const { error } = await supabase
        .from("orders")
        .update({
          status: "preparing",
          kds_started_at: new Date().toISOString()
        })
        .eq("id", id);

      if (error) {
        console.error("Error starting preparation:", error);
        toast.error(error.message);
        return;
      }

      toast.success("Cooking started");
      queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
    } catch (error) {
      console.error("Exception in startPreparing:", error);
      toast.error("Failed to start preparation");
    }
  };

  const markReady = async (id: string) => {
    try {
      const order = await fetchOrderDetails(id);
      if (!order) {
        toast.error("Order not found");
        return;
      }

      const { error } = await supabase
        .from("orders")
        .update({ status: "ready" })
        .eq("id", id);

      if (error) {
        console.error("Error marking order as ready:", error);
        toast.error(error.message);
        return;
      }

      toast.success("Order ready!", {
        icon: <SquareCheckBig className="w-4 h-4 text-green-500" />,
      });
      queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
    } catch (error: any) {
      console.error("Exception in markReady:", error);
      toast.error(error.message || "Failed to mark order as ready");
    }
  };

  const completeOrder = async (id: string) => {
    try {
      const order = await fetchOrderDetails(id);
      if (!order) {
        toast.error("Order not found");
        return;
      }

      // Get table info from the order
      const tableId = order.table_id;
      const tableNumber = order.table_number;
      
      console.log("🔍 Completing order:", {
        orderId: order.id,
        orderNumber: order.order_number,
        tableId: tableId,
        tableNumber: tableNumber,
        orderType: order.order_type,
        status: order.status
      });

      // Update order status to completed
      const { data, error } = await supabase
        .from("orders")
        .update({
          status: "completed",
          kds_completed_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select();

      if (error) {
        console.error("Error completing order:", error);
        toast.error(error.message);
        return;
      }

      console.log(`✅ Order #${order.order_number} completed`);

      // Reset table status if this was a dine-in order
      const isDineIn = order.order_type === 'dine_in' || order.order_type === 'dine-in';
      
      if (isDineIn && (tableId || tableNumber)) {
        console.log(`🍽️ Resetting table for dine-in order #${order.order_number}`);
        
        try {
          let query = supabase
            .from("restaurant_tables")
            .update({ 
              status: "available",
              current_order_id: null 
            });

          // Prefer table_id if available, otherwise use table_number
          if (tableId) {
            query = query.eq("id", tableId);
            console.log(`🔍 Resetting by table ID: ${tableId}`);
          } else if (tableNumber) {
            query = query.eq("table_number", tableNumber);
            console.log(`🔍 Resetting by table number: ${tableNumber}`);
          }

          const { data: tableData, error: tableError } = await query.select();

          if (tableError) {
            console.error("Error resetting table status:", tableError);
            toast.warning("Order completed but table status update failed");
          } else if (tableData && tableData.length > 0) {
            console.log(`✅ Table ${tableNumber || tableId} reset to available`, tableData);
          } else {
            console.log(`⚠️ No table found with ${tableId ? 'ID' : 'number'} ${tableId || tableNumber}`);
            
            // Try the other method as fallback
            if (tableId && tableNumber) {
              console.log(`🔄 Trying fallback with table_number: ${tableNumber}`);
              const { data: fallbackData, error: fallbackError } = await supabase
                .from("restaurant_tables")
                .update({ 
                  status: "available",
                  current_order_id: null 
                })
                .eq("table_number", tableNumber)
                .select();

              if (!fallbackError && fallbackData && fallbackData.length > 0) {
                console.log(`✅ Table #${tableNumber} reset to available (fallback)`, fallbackData);
              }
            }
          }
        } catch (tableError) {
          console.error("Error in table reset:", tableError);
        }
      } else {
        console.log(`ℹ️ Order #${order.order_number} is not a dine-in order or has no table info`);
      }

      toast.success("Order completed!");
      queryClient.invalidateQueries({ queryKey: ["kds_orders"] });
      queryClient.invalidateQueries({ queryKey: ["tables"] });
      
    } catch (error) {
      console.error("Exception in completeOrder:", error);
      toast.error("Failed to complete order");
    }
  };

  /* ---------------- GROUPING ---------------- */

  const pending = useMemo(
    () => orders.filter(o => o.status === "pending"),
    [orders]
  );

  const preparing = useMemo(
    () => orders.filter(o => o.status === "preparing"),
    [orders]
  );

  const ready = useMemo(
    () => orders.filter(o => o.status === "ready"),
    [orders]
  );

  /* ---------------- ERROR STATE ---------------- */

  if (error) {
    return (
      <div className="h-screen w-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <Card className="max-w-md w-full p-8 text-center shadow-xl">
          <div className="flex flex-col items-center">
            <div className="p-4 bg-gradient-to-br from-red-100 to-red-50 rounded-full mb-4">
              <AlertCircle className="w-12 h-12 text-red-500" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Connection Error</h2>
            <p className="text-gray-600 mb-6">Unable to load orders. Please check your connection.</p>
            <Button 
              onClick={() => queryClient.invalidateQueries({ queryKey: ["kds_orders"] })}
              className="w-full bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
            >
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Retry
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  /* ---------------- LOADING ---------------- */

  if (isLoading) {
    return (
      <div className="h-screen w-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-orange-200 rounded-full animate-spin border-t-orange-500"></div>
            <Flame className="w-6 h-6 text-orange-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-gray-600 mt-4 font-medium">Loading orders...</p>
        </div>
      </div>
    );
  }

  const selectedBranchName = selectedBranch === "all" 
    ? "All Branches" 
    : branches.find((b: any) => b.id === selectedBranch)?.branch_name || "Select Branch";

  /* ---------------- UI ---------------- */

  return (
    <div className="h-screen w-screen overflow-hidden bg-gradient-to-br from-gray-50 via-white to-gray-50 flex flex-col">

      {/* HEADER */}
      <header className="flex-shrink-0 bg-white border-b-2 border-gray-200 shadow-lg">
        <div className="h-16 px-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl shadow-lg shadow-orange-500/30">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-gray-900 to-gray-600 bg-clip-text text-transparent">
                Kitchen Display
              </h1>
              <p className="text-[10px] text-gray-500 font-medium flex items-center gap-1">
                <CircleCheck className="w-3 h-3 text-green-500" />
                Live Orders
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Branch Selector */}
            <div className="relative">
              <button
                onClick={() => setIsBranchOpen(!isBranchOpen)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-all duration-200 border border-gray-200 shadow-sm"
              >
                <Store className="w-4 h-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">
                  <span className="text-gray-400 font-normal mr-1">Branch:</span>
                  {selectedBranchName}
                </span>
                <ChevronDown className={cn(
                  "w-4 h-4 text-gray-500 transition-transform duration-200",
                  isBranchOpen && "rotate-180"
                )} />
              </button>

              {isBranchOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 py-2 overflow-hidden">
                  <button
                    onClick={() => {
                      setSelectedBranch("all");
                      setIsBranchOpen(false);
                    }}
                    className={cn(
                      "w-full text-left px-4 py-2 text-sm hover:bg-orange-50 transition-colors",
                      selectedBranch === "all" && "bg-orange-50 text-orange-600 font-semibold"
                    )}
                  >
                    <Store className="w-4 h-4 inline mr-2" />
                    All Branches
                  </button>
                  {branches.map((branch: any) => (
                    <button
                      key={branch.id}
                      onClick={() => {
                        setSelectedBranch(branch.id);
                        setIsBranchOpen(false);
                      }}
                      className={cn(
                        "w-full text-left px-4 py-2 text-sm hover:bg-orange-50 transition-colors",
                        selectedBranch === branch.id && "bg-orange-50 text-orange-600 font-semibold"
                      )}
                    >
                      <Store className="w-4 h-4 inline mr-2" />
                      {branch.branch_name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Logout Button */}
            <Button
              onClick={signOut}
              variant="ghost"
              size="sm"
              className="flex items-center gap-2 text-gray-500 hover:text-red-600 hover:bg-red-50 h-9 px-4 rounded-xl transition-all duration-200"
            >
              <LogOut className="w-4 h-4" />
              <span className="text-sm font-medium">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* STATS - Pending → Preparing → Ready → Total */}
      <div className="flex-shrink-0 px-6 py-3 bg-white border-b border-gray-200">
        <div className="flex gap-8">
          {/* PENDING STAT */}
          <div className="flex items-center gap-3 group">
            <div className="p-2 bg-gradient-to-br from-blue-100 to-blue-200 rounded-xl shadow-sm group-hover:shadow-md transition-all">
              <ListOrdered className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Pending</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-blue-600">{pending.length}</p>
                <span className="text-xs text-gray-400">orders</span>
              </div>
            </div>
          </div>

          <div className="w-px h-12 bg-gray-200"></div>

          {/* PREPARING STAT */}
          <div className="flex items-center gap-3 group">
            <div className="p-2 bg-gradient-to-br from-yellow-100 to-yellow-200 rounded-xl shadow-sm group-hover:shadow-md transition-all">
              <Clock className="w-5 h-5 text-yellow-600" />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Preparing</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-yellow-600">{preparing.length}</p>
                <span className="text-xs text-gray-400">orders</span>
              </div>
            </div>
          </div>

          <div className="w-px h-12 bg-gray-200"></div>

          {/* READY STAT */}
          <div className="flex items-center gap-3 group">
            <div className="p-2 bg-gradient-to-br from-green-100 to-green-200 rounded-xl shadow-sm group-hover:shadow-md transition-all">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Ready</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-green-600">{ready.length}</p>
                <span className="text-xs text-gray-400">orders</span>
              </div>
            </div>
          </div>

          <div className="w-px h-12 bg-gray-200"></div>

          {/* TOTAL STAT */}
          <div className="flex items-center gap-3 group">
            <div className="p-2 bg-gradient-to-br from-purple-100 to-purple-200 rounded-xl shadow-sm group-hover:shadow-md transition-all">
              <Zap className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Total</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-purple-600">{orders.length}</p>
                <span className="text-xs text-gray-400">orders</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CONTENT - 3 Columns */}
      <div className="flex-1 min-h-0 p-4">
        <div className="grid grid-cols-3 gap-4 h-full">

          {/* PENDING COLUMN */}
          <div className="flex flex-col min-h-0 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="flex-shrink-0 px-5 py-3 bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-blue-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-blue-500 rounded-lg shadow-lg shadow-blue-500/30">
                    <ListOrdered className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="font-bold text-gray-900">Pending</h2>
                </div>
                <Badge className="bg-blue-500 text-white border-0 px-3 py-1">
                  {pending.length} orders
                </Badge>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4 bg-white">
              {pending.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="p-4 bg-gray-100 rounded-full mb-3">
                    <Bell className="w-10 h-10 text-gray-400" />
                  </div>
                  <p className="text-gray-500 font-medium">No pending orders</p>
                  <p className="text-sm text-gray-400">All orders are being processed</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pending.map((order) => {
                    const elapsed = getElapsed(order.created_at);
                    
                    return (
                      <Card 
                        key={order.id} 
                        className="p-4 hover:shadow-lg transition-all duration-300 border-l-4 border-l-blue-500 bg-gradient-to-r from-white to-blue-50/30"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-lg font-bold text-gray-900">#{order.order_number}</span>
                              <Badge variant="outline" className="text-[10px] capitalize flex items-center gap-1">
                                {getOrderTypeIcon(order.order_type)}
                                {formatOrderType(order.order_type)}
                              </Badge>
                            </div>
                            {order.customer_name && (
                              <p className="text-xs text-gray-600">Customer: {order.customer_name}</p>
                            )}
                            {order.table_number && (
                              <p className="text-xs text-gray-500">Table: {order.table_number}</p>
                            )}
                            {order.branches && (
                              <p className="text-xs text-gray-500 flex items-center gap-1">
                                <Store className="w-3 h-3" />
                                {order.branches.branch_name}
                              </p>
                            )}
                            {order.payment_status && (
                              <Badge variant="outline" className="text-[10px] mt-1 bg-green-50 text-green-700 border-green-200">
                                ✓ Paid
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-sm font-mono font-bold px-3 py-1.5 rounded-xl bg-blue-100 text-blue-600">
                            <Timer className="w-4 h-4" />
                            {elapsed}
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-3">
                          {order.order_items?.slice(0, 3).map((item) => (
                            <div key={item.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-50 last:border-0">
                              <span className="text-gray-700 font-medium truncate">
                                {item.menu_items?.name || item.combos?.name || "Item"}
                                {item.special_instructions && (
                                  <span className="text-[10px] text-gray-400 ml-2 bg-gray-100 px-1.5 py-0.5 rounded">
                                    special
                                  </span>
                                )}
                              </span>
                              <Badge variant="secondary" className="text-xs font-medium">
                                x{item.quantity}
                              </Badge>
                            </div>
                          ))}
                          {order.order_items?.length > 3 && (
                            <p className="text-xs text-gray-400 font-medium">
                              +{order.order_items.length - 3} more items
                            </p>
                          )}
                        </div>

                        <Button
                          onClick={() => startPreparing(order.id)}
                          className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold h-9 shadow-lg shadow-blue-500/30 hover:shadow-blue-500/50 transition-all duration-200"
                        >
                          <ChefHat className="w-4 h-4 mr-2" />
                          Start Cooking
                        </Button>
                      </Card>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* PREPARING COLUMN */}
          <div className="flex flex-col min-h-0 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="flex-shrink-0 px-5 py-3 bg-gradient-to-r from-yellow-50 to-orange-50 border-b border-yellow-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-yellow-500 rounded-lg shadow-lg shadow-yellow-500/30">
                    <Clock className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="font-bold text-gray-900">Preparing</h2>
                </div>
                <Badge className="bg-yellow-500 text-white border-0 px-3 py-1">
                  {preparing.length} orders
                </Badge>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4 bg-white">
              {preparing.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="p-4 bg-gray-100 rounded-full mb-3">
                    <Coffee className="w-10 h-10 text-gray-400" />
                  </div>
                  <p className="text-gray-500 font-medium">No orders preparing</p>
                  <p className="text-sm text-gray-400">Waiting for new orders</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {preparing.map((order) => {
                    const status = getTimeStatus(
                      order.kds_started_at || order.created_at
                    );
                    const elapsed = getElapsed(
                      order.kds_started_at || order.created_at
                    );

                    return (
                      <Card 
                        key={order.id} 
                        className={cn(
                          "p-4 hover:shadow-lg transition-all duration-300 border-l-4",
                          status.border,
                          status.pulse && "animate-pulse"
                        )}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-lg font-bold text-gray-900">#{order.order_number}</span>
                              <Badge variant="outline" className="text-[10px] capitalize flex items-center gap-1">
                                {getOrderTypeIcon(order.order_type)}
                                {formatOrderType(order.order_type)}
                              </Badge>
                            </div>
                            {order.customer_name && (
                              <p className="text-xs text-gray-600">Customer: {order.customer_name}</p>
                            )}
                            {order.table_number && (
                              <p className="text-xs text-gray-500">Table: {order.table_number}</p>
                            )}
                            {order.branches && (
                              <p className="text-xs text-gray-500 flex items-center gap-1">
                                <Store className="w-3 h-3" />
                                {order.branches.branch_name}
                              </p>
                            )}
                          </div>
                          <div className={cn(
                            "flex items-center gap-2 text-sm font-mono font-bold px-3 py-1.5 rounded-xl",
                            status.color,
                            status.bg
                          )}>
                            <Timer className="w-4 h-4" />
                            {elapsed}
                            <span className="text-[10px] font-normal opacity-75">({status.label})</span>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-3">
                          {order.order_items?.slice(0, 3).map((item) => (
                            <div key={item.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-50 last:border-0">
                              <span className="text-gray-700 font-medium truncate">
                                {item.menu_items?.name || item.combos?.name || "Item"}
                                {item.special_instructions && (
                                  <span className="text-[10px] text-gray-400 ml-2 bg-gray-100 px-1.5 py-0.5 rounded">
                                    special
                                  </span>
                                )}
                              </span>
                              <Badge variant="secondary" className="text-xs font-medium">
                                x{item.quantity}
                              </Badge>
                            </div>
                          ))}
                          {order.order_items?.length > 3 && (
                            <p className="text-xs text-gray-400 font-medium">
                              +{order.order_items.length - 3} more items
                            </p>
                          )}
                        </div>

                        <Button
                          onClick={() => markReady(order.id)}
                          size="sm"
                          className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600 text-white font-semibold h-9 shadow-lg shadow-yellow-500/30 hover:shadow-yellow-500/50 transition-all duration-200"
                        >
                          <SquareCheckBig className="w-4 h-4 mr-2" />
                          Mark as Ready
                        </Button>
                      </Card>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </div>

          {/* READY COLUMN */}
          <div className="flex flex-col min-h-0 bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="flex-shrink-0 px-5 py-3 bg-gradient-to-r from-green-50 to-emerald-50 border-b border-green-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 bg-green-500 rounded-lg shadow-lg shadow-green-500/30">
                    <CheckCircle2 className="w-4 h-4 text-white" />
                  </div>
                  <h2 className="font-bold text-gray-900">Ready</h2>
                </div>
                <Badge className="bg-green-500 text-white border-0 px-3 py-1">
                  {ready.length} orders
                </Badge>
              </div>
            </div>

            <ScrollArea className="flex-1 p-4 bg-white">
              {ready.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="p-4 bg-gray-100 rounded-full mb-3">
                    <Package className="w-10 h-10 text-gray-400" />
                  </div>
                  <p className="text-gray-500 font-medium">No orders ready</p>
                  <p className="text-sm text-gray-400">Orders appear here when ready</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {ready.map((order) => (
                    <Card 
                      key={order.id} 
                      className="p-4 hover:shadow-lg transition-all duration-300 border-l-4 border-l-green-500 bg-gradient-to-r from-white to-green-50/30"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg font-bold text-green-600">#{order.order_number}</span>
                            <Badge variant="outline" className="text-[10px] capitalize flex items-center gap-1">
                              {getOrderTypeIcon(order.order_type)}
                              {formatOrderType(order.order_type)}
                            </Badge>
                          </div>
                          {order.customer_name && (
                            <p className="text-xs text-gray-600">Customer: {order.customer_name}</p>
                          )}
                          {order.table_number && (
                            <p className="text-xs text-gray-500">Table: {order.table_number}</p>
                          )}
                          {order.branches && (
                            <p className="text-xs text-gray-500 flex items-center gap-1">
                              <Store className="w-3 h-3" />
                              {order.branches.branch_name}
                            </p>
                          )}
                        </div>
                        <Badge className="bg-gradient-to-r from-green-500 to-emerald-500 text-white border-0 px-3 py-1.5 shadow-lg shadow-green-500/30">
                          <CircleCheck className="w-3 h-3 mr-1.5" />
                          Ready
                        </Badge>
                      </div>

                      <div className="space-y-1.5 mb-3">
                        {order.order_items?.slice(0, 3).map((item) => (
                          <div key={item.id} className="flex items-center justify-between text-sm py-1 border-b border-gray-50 last:border-0">
                            <span className="text-gray-700 font-medium truncate">
                              {item.menu_items?.name || item.combos?.name || "Item"}
                            </span>
                            <Badge variant="secondary" className="text-xs font-medium">
                              x{item.quantity}
                            </Badge>
                          </div>
                        ))}
                        {order.order_items?.length > 3 && (
                          <p className="text-xs text-gray-400 font-medium">
                            +{order.order_items.length - 3} more items
                          </p>
                        )}
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => completeOrder(order.id)}
                        className="w-full border-2 border-green-200 hover:bg-gradient-to-r hover:from-green-50 hover:to-emerald-50 hover:border-green-400 text-green-700 font-semibold h-9 transition-all duration-200"
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Complete Order
                      </Button>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

        </div>
      </div>
    </div>
  );
};

export default KDS;