import { useState, useRef, useMemo, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useReactToPrint } from "react-to-print";
import { toast } from "sonner";

import { MenuGrid } from "@/components/pos/MenuGrid";
import { OrderPanel } from "@/components/pos/OrderPanel";
import { ReceiptPrint } from "@/components/pos/ReceiptPrint";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { PushNotifications } from "@/components/notifications/PushNotifications";
import { SmartRecommendations } from "@/components/pos/SmartRecommendations";
import { VoiceOrdering } from "@/components/pos/VoiceOrdering";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Label,
} from "@/components/ui/label";

import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";

import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

import {
  LogOut,
  User,
  Search,
  Store,
  CreditCard,
  Coins,
  Smartphone,
  Users,
  Package,
  Car,
  Truck,
  Receipt,
  CheckCircle,
  AlertCircle,
  Bell,
  Loader2,
  ListOrdered,
  Clock,
  DollarSign,
  RefreshCw,
} from "lucide-react";

/* ---------------- HELPER FUNCTIONS ---------------- */

// Helper function to generate unique IDs (fallback for crypto.randomUUID)
const generateId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
};

// Helper function to validate UUID
const isValidUUID = (uuid: string) => {
  if (!uuid) return false;
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
};

/* ---------------- TYPES ---------------- */

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  menu_item_id?: string;
  combo_id?: string;
  image_url?: string;
  category_id?: string;
}

interface PendingOrder {
  id: string;
  order_number: number;
  order_type: string;
  status: string;
  pos_status: string;
  payment_status: string;
  total_amount: number;
  customer_name?: string;
  customer_phone?: string;
  table_number?: string;
  created_at: string;
  order_items: any[];
}

/* ---------------- COMPONENT ---------------- */

const POS = () => {
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();

  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "easypaisa" | "card">("cash");
  const [orderType, setOrderType] = useState<"dine_in" | "takeaway" | "drive_thru" | "delivery">("dine_in");
  const [customerPhone, setCustomerPhone] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [selectedTableId, setSelectedTableId] = useState<string>("");
  const [selectedBranch, setSelectedBranch] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState("");
  const [lastOrder, setLastOrder] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [defaultCashierId, setDefaultCashierId] = useState<string | null>(null);
  const receiptRef = useRef<HTMLDivElement>(null);

  // State for verification
  const [selectedPendingOrder, setSelectedPendingOrder] = useState<PendingOrder | null>(null);
  const [isVerifyDialogOpen, setIsVerifyDialogOpen] = useState(false);
  const [verifyPaymentMethod, setVerifyPaymentMethod] = useState<"cash" | "card" | "easypaisa">("cash");
  const [isVerifying, setIsVerifying] = useState(false);
  // Track previous pending count to reduce console spam
  const prevPendingCount = useRef<number>(0);

  /* ---------------- HELPERS ---------------- */

  const calculateTotals = () => {
    const subtotal = orderItems.reduce((sum, item) => sum + item.subtotal, 0);
    const tax = subtotal * 0.16;
    const total = subtotal + tax;
    return { subtotal, tax, total };
  };

  /* ---------------- DATA ---------------- */

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("categories")
          .select("*")
          .eq("active", true)
          .order("display_order");

        if (error) throw error;
        return data || [];
      } catch (error) {
        console.warn("Error fetching categories:", error);
        return [];
      }
    },
  });

  // Fetch menu items
  const { data: menuItems = [] } = useQuery({
    queryKey: ["menu-items"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("menu_items")
          .select("*")
          .eq("active", true)
          .order("display_order");

        if (error) throw error;
        return data || [];
      } catch (error) {
        console.warn("Error fetching menu items:", error);
        return [];
      }
    },
  });

  // Fetch branches
  const { data: branches = [] } = useQuery({
    queryKey: ["branches"],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("branches")
          .select("*")
          .eq("active", true);

        if (error) {
          console.error("❌ Error fetching branches:", error);
          return [{ 
            id: "f51bde1e-1cd6-48e5-9590-5cb5ad02c502", 
            branch_name: "Main Branch", 
            address: "123 Main Street",
            active: true 
          }];
        }
        
        if (!data || data.length === 0) {
          console.warn("⚠️ No branches found in database, using default");
          return [{ 
            id: "f51bde1e-1cd6-48e5-9590-5cb5ad02c502", 
            branch_name: "Main Branch", 
            address: "123 Main Street",
            active: true 
          }];
        }
        
        console.log("✅ Branches loaded from database:", data.length, "branches");
        return data;
      } catch (error) {
        console.error("❌ Error in branches query:", error);
        return [{ 
          id: "f51bde1e-1cd6-48e5-9590-5cb5ad02c502", 
          branch_name: "Main Branch", 
          address: "123 Main Street",
          active: true 
        }];
      }
    },
    retry: 1,
    staleTime: 1000 * 60 * 5,
  });

  // Set default branch when branches load
  useEffect(() => {
    if (branches && branches.length > 0) {
      const firstBranch = branches[0];
      if (firstBranch && firstBranch.id && !selectedBranch) {
        setSelectedBranch(firstBranch.id);
        // Only log once
        if (prevPendingCount.current === 0) {
          console.log("✅ Selected branch set to:", firstBranch.id, firstBranch.branch_name);
        }
      }
    }
  }, [branches]);

  // Fetch tables - Updated to handle null branch_id and show all tables
const { data: tables = [], isLoading: tablesLoading, refetch: refetchTables } = useQuery({
  queryKey: ["tables", selectedBranch],
  queryFn: async () => {
    try {
      console.log("📋 Fetching tables for branch:", selectedBranch);
      
      // Build the query - get all tables
      let query = supabase
        .from("restaurant_tables")
        .select("id, branch_id, table_number, seats, status")
        .order("table_number");

      // If a branch is selected AND it's not "all", filter by branch_id
      // Also handle the case where branch_id might be null (global tables)
      if (selectedBranch && selectedBranch !== "all") {
        // Get tables that either match the branch OR have null branch_id (global tables)
        query = query.or(`branch_id.eq.${selectedBranch},branch_id.is.null`);
      }

      const { data, error } = await query;
      
      if (error) {
        console.error("❌ Error fetching tables:", error);
        // Fallback: get all tables
        const { data: allTables, error: allError } = await supabase
          .from("restaurant_tables")
          .select("id, branch_id, table_number, seats, status")
          .order("table_number");
        
        if (allError) {
          console.error("❌ Error fetching all tables:", allError);
          return [];
        }
        
        console.log("✅ All tables loaded (fallback):", allTables?.length || 0);
        return allTables ?? [];
      }
      
      console.log("✅ Tables loaded:", data?.length || 0, "tables");
      console.log("📋 Tables data:", data);
      return data ?? [];
      
    } catch (error) {
      console.error("❌ Error fetching tables:", error);
      return [];
    }
  },
  enabled: true, // Always fetch tables
  retry: 2,
  staleTime: 1000 * 60 * 2, // 2 minutes
});
  // Fetch user profile
  const { data: profile } = useQuery({
    queryKey: ["cashier-profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (error) throw error;
        return data;
      } catch (error) {
        console.warn("Error fetching profile:", error);
        return null;
      }
    },
    enabled: !!user,
  });

  // Fetch pending orders for POS verification
  const { data: pendingOrders = [], isLoading: pendingLoading, refetch: refetchPending } = useQuery({
    queryKey: ["pos_pending_orders", selectedBranch],
    queryFn: async () => {
      try {
        let query = supabase
          .from("orders")
          .select(`
            *,
            order_items (
              *,
              menu_items (name),
              combos (name)
            )
          `)
          .eq('pos_status', 'pending')
          .order('created_at', { ascending: true });

        if (selectedBranch && selectedBranch !== "all") {
          query = query.eq('branch_id', selectedBranch);
        }

        const { data, error } = await query;
        
        if (error) {
          console.error("❌ Error fetching pending orders:", error);
          return [];
        }
        
        // Only log when count changes
        if (data?.length !== prevPendingCount.current) {
          console.log(`📋 Pending orders: ${data?.length || 0} order(s)`);
          prevPendingCount.current = data?.length || 0;
        }
        
        return data || [];
      } catch (error) {
        console.error("❌ Error in pending orders query:", error);
        return [];
      }
    },
    refetchInterval: 5000,
  });

  /* ---------------- ENSURE DEFAULT CASHIER ---------------- */

  const ensureDefaultCashier = async () => {
    try {
      const { data: existingProfiles, error: fetchError } = await supabase
        .from("profiles")
        .select("id")
        .limit(1);
      
      if (fetchError) {
        console.error("❌ Error fetching profiles:", fetchError);
        return null;
      }
      
      if (existingProfiles && existingProfiles.length > 0) {
        const cashierId = existingProfiles[0].id;
        console.log("✅ Cashier profile found:", cashierId);
        return cashierId;
      }
      
      console.log("📝 Creating default cashier profile...");
      
      const newCashierId = crypto.randomUUID ? crypto.randomUUID() : generateId();
      
      const { data: newProfile, error: createError } = await supabase
        .from("profiles")
        .insert({
          id: newCashierId,
          full_name: "System Cashier",
          email: "cashier@system.com",
          role: "cashier",
          created_at: new Date().toISOString()
        })
        .select()
        .single();
      
      if (createError) {
        console.error("❌ Error creating default cashier:", createError);
        
        const { data: retryProfile, error: retryError } = await supabase
          .from("profiles")
          .insert({
            id: newCashierId,
            full_name: "System Cashier",
            role: "cashier"
          })
          .select()
          .single();
        
        if (retryError) {
          console.error("❌ Retry failed:", retryError);
          return null;
        }
        
        if (retryProfile) {
          console.log("✅ Created default cashier (without email):", retryProfile.id);
          return retryProfile.id;
        }
        
        return null;
      }
      
      if (newProfile) {
        console.log("✅ Created default cashier profile:", newProfile.id);
        return newProfile.id;
      }
      
      return null;
    } catch (error) {
      console.error("❌ Error in ensureDefaultCashier:", error);
      return null;
    }
  };

  // Initialize default cashier on component mount
  useEffect(() => {
    const initCashier = async () => {
      const cashierId = await ensureDefaultCashier();
      if (cashierId) {
        setDefaultCashierId(cashierId);
      } else {
        console.warn("⚠️ Could not initialize default cashier");
      }
    };
    
    initCashier();
  }, []);

  /* ---------------- REALTIME SUBSCRIPTION ---------------- */

  useEffect(() => {
    const channel = supabase
      .channel('pos-realtime')
      .on('broadcast', { event: 'new-order' }, (payload) => {
        console.log('📦 New order received in POS:', payload?.payload?.orderNumber || '');
        queryClient.invalidateQueries({ queryKey: ['pos_pending_orders'] });
        toast.info('New order received! 👀', {
          icon: <Bell className="w-4 h-4 text-blue-500" />,
        });
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['pos_pending_orders'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  /* ---------------- OPTIMIZED GROUPING ---------------- */

  const itemsByCategory = useMemo(() => {
    return menuItems.reduce((acc: any, item: any) => {
      if (!acc[item.category_id]) acc[item.category_id] = [];
      acc[item.category_id].push(item);
      return acc;
    }, {});
  }, [menuItems]);

  const filteredItems = useMemo(() => {
    if (!searchQuery) return menuItems;
    return menuItems.filter((item: any) =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [menuItems, searchQuery]);

  /* ---------------- ACTIONS ---------------- */

  const handleItemSelect = (item: any) => {
    const existing = orderItems.find(i => i.menu_item_id === item.id);

    if (existing) {
      setOrderItems(prev =>
        prev.map(i =>
          i.menu_item_id === item.id
            ? {
                ...i,
                quantity: i.quantity + 1,
                subtotal: (i.quantity + 1) * i.unit_price,
              }
            : i
        )
      );
    } else {
      setOrderItems(prev => [
        ...prev,
        {
          id: generateId(),
          name: item.name,
          quantity: 1,
          unit_price: item.price || item.base_price || 0,
          subtotal: item.price || item.base_price || 0,
          menu_item_id: item.id,
          category_id: item.category_id,
          image_url: item.image_url,
        },
      ]);
    }

    toast.success(`${item.name} added`);
  };

  const handleRemoveItem = (id: string) => {
    setOrderItems(prev => prev.filter(i => i.id !== id));
  };

  const handleClear = () => setOrderItems([]);

  const handleCheckout = () => {
    if (!orderItems.length) {
      toast.error("Add items first");
      return;
    }
    
    if (!selectedBranch) {
      toast.warning("Please select a branch from the header");
      return;
    }
    
    setCheckoutOpen(true);
  };

  /* ---------------- GET VALID CASHIER ID ---------------- */

  const getValidCashierId = async (): Promise<string | null> => {
    // First, try to use the authenticated user's ID
    if (user?.id && isValidUUID(user.id)) {
      const { data: userProfile, error: userError } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", user.id)
        .single();
      
      if (!userError && userProfile) {
        return user.id;
      }
    }
    
    if (defaultCashierId && isValidUUID(defaultCashierId)) {
      return defaultCashierId;
    }
    
    try {
      const { data: anyProfile, error: anyError } = await supabase
        .from("profiles")
        .select("id")
        .limit(1)
        .single();
      
      if (!anyError && anyProfile) {
        return anyProfile.id;
      }
    } catch (error) {
      // Silent fail
    }
    
    const tempId = crypto.randomUUID ? crypto.randomUUID() : generateId();
    return tempId;
  };

  /* ---------------- VERIFY ORDER ---------------- */

  const handleVerifyOrder = async () => {
    if (!selectedPendingOrder) {
      toast.error("No order selected");
      return;
    }

    setIsVerifying(true);
    try {
      const cashierId = await getValidCashierId();
      
      if (!cashierId) {
        toast.error("Could not get cashier ID. Please contact admin.");
        return;
      }

      console.log(`🔍 Verifying order #${selectedPendingOrder.order_number}...`);

      const { error } = await supabase
        .from('orders')
        .update({
          pos_status: 'verified',
          payment_status: 'paid',
          cashier_id: cashierId,
          payment_method: verifyPaymentMethod,
          cashier_verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedPendingOrder.id);

      if (error) {
        console.error("❌ Error verifying order:", error);
        toast.error(error.message || "Failed to verify order");
        return;
      }

      console.log(`✅ Order #${selectedPendingOrder.order_number} verified!`);

      // Notify KDS using send() (works correctly)
      try {
        const channel = supabase.channel('kds-realtime');
        await channel.send({
          type: 'broadcast',
          event: 'order-verified',
          payload: { 
            orderId: selectedPendingOrder.id,
            orderNumber: selectedPendingOrder.order_number,
            timestamp: new Date().toISOString()
          },
        });
        console.log(`✅ Broadcast sent to KDS for order #${selectedPendingOrder.order_number}`);
      } catch (broadcastError) {
        console.error('Error sending broadcast to KDS:', broadcastError);
      }

      toast.success(`Order #${selectedPendingOrder.order_number} verified and sent to kitchen! 🍳`);

      setIsVerifyDialogOpen(false);
      setSelectedPendingOrder(null);
      refetchPending();
      
    } catch (error: any) {
      console.error("❌ Error in verification:", error);
      toast.error(error.message || "Failed to verify order");
    } finally {
      setIsVerifying(false);
    }
  };

  const openVerifyDialog = (order: PendingOrder) => {
    setSelectedPendingOrder(order);
    setVerifyPaymentMethod("cash");
    setIsVerifyDialogOpen(true);
  };

  /* ---------------- CHECKOUT ---------------- */

  const confirmCheckout = async () => {
    if (isSubmitting) return;
    
    try {
      setIsSubmitting(true);

      // Validate branch selection
      if (!selectedBranch) {
        toast.error("Please select a valid branch");
        return;
      }

      // Validate dine-in table selection
      if (orderType === "dine_in") {
        if (!selectedTableId || selectedTableId === "" || selectedTableId === "no-tables") {
          toast.error("Please select a table for dine-in orders");
          return;
        }
        
        if (!tables || tables.length === 0) {
          toast.error("No tables available. Please refresh and try again.");
          return;
        }
        
        const selectedTable = tables.find(t => t.id === selectedTableId);
        if (!selectedTable) {
          toast.error("Selected table is not available. Please select another table.");
          return;
        }
        
        if (!isValidUUID(selectedTable.id)) {
          toast.error("Invalid table selection. Please select a valid table.");
          return;
        }
        
        // Check if table is available
        if (selectedTable.status !== "available") {
          toast.error(`Table #${selectedTable.table_number} is currently occupied. Please select another table.`);
          return;
        }
      }

      const { subtotal, tax, total } = calculateTotals();

      // Get valid cashier ID
      const cashierId = await getValidCashierId();
      
      if (!cashierId) {
        toast.error("Could not find or create a cashier profile. Please contact admin.");
        return;
      }

      // CRITICAL: Orders from POS are automatically verified
      const orderData: any = {
        order_type: orderType,
        status: 'pending',
        pos_status: 'verified', // ✅ AUTOMATICALLY VERIFIED (cashier created it)
        payment_status: 'paid', // ✅ Payment is already processed
        payment_method: paymentMethod, // ✅ Payment method is already selected
        total_amount: total,
        tax_amount: tax,
        branch_id: selectedBranch,
        cashier_id: cashierId,
        cashier_verified_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      // Add customer info
      if (selectedCustomer?.id && isValidUUID(selectedCustomer.id)) {
        orderData.customer_id = selectedCustomer.id;
        orderData.customer_name = selectedCustomer.name;
      }

      if (customerPhone) {
        orderData.customer_phone = customerPhone;
      }

      // Add table info for dine-in
      if (orderType === 'dine_in' && selectedTableId) {
        const selectedTable = tables.find(t => t.id === selectedTableId);
        if (selectedTable && isValidUUID(selectedTable.id)) {
          orderData.table_id = selectedTable.id;
          orderData.table_number = selectedTable.table_number;
        } else {
          toast.error('Invalid table selection. Please select a valid table.');
          return;
        }
      }

      console.log("📝 Creating POS order with data:", orderData);

      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert([orderData])
        .select()
        .single();

      if (orderError) {
        console.error("❌ Order creation error:", orderError);
        throw new Error(orderError.message || "Failed to create order");
      }

      // Create order items
      if (orderItems.length > 0) {
        const orderItemsData = orderItems.map(item => ({
          order_id: order.id,
          menu_item_id: item.menu_item_id || null,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: item.subtotal,
          kds_status: "pending",
        }));

        const { error: itemsError } = await supabase
          .from("order_items")
          .insert(orderItemsData);

        if (itemsError) {
          console.error("Order items error:", itemsError);
          throw new Error(itemsError.message || "Failed to create order items");
        }
      }

      // Update table status if dine-in
      if (orderType === "dine_in" && selectedTableId) {
        try {
          await supabase
            .from("restaurant_tables")
            .update({ status: "occupied" })
            .eq("id", selectedTableId);
        } catch (tableError) {
          console.warn("Table status update failed:", tableError);
        }
      }

      // 🔔 Send to KDS immediately using send() (works correctly)
      try {
        const channel = supabase.channel('kds-realtime');
        await channel.send({
          type: 'broadcast',
          event: 'order-verified',
          payload: { 
            orderId: order.id,
            orderNumber: order.order_number,
            timestamp: new Date().toISOString()
          },
        });
        console.log(`✅ Broadcast sent to KDS for order #${order.order_number}`);
      } catch (broadcastError) {
        console.error('Error sending broadcast to KDS:', broadcastError);
      }

      // Store last order for receipt
      setLastOrder({
        orderNumber: order.order_number,
        orderType: order.order_type,
        items: orderItems,
        subtotal,
        tax,
        total,
        paymentMethod,
        cashierName: profile?.full_name || "Cashier",
        customerName: selectedCustomer?.name || "Guest",
      });

      setOrderItems([]);
      setCheckoutOpen(false);
      setSelectedTableId("");

      toast.success(`Order #${order.order_number} created and sent to kitchen! 🍳`);

      setTimeout(() => {
        handlePrint();
      }, 500);
      
    } catch (err: any) {
      console.error("Checkout error:", err);
      toast.error(err.message || "Failed to place order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrint = useReactToPrint({ 
    contentRef: receiptRef,
    onError: (error) => console.error("Print error:", error),
  });

  /* ---------------- UI ---------------- */

  return (
    <div className="h-screen flex flex-col">

      {/* HEADER */}
      <header className="bg-gradient-to-r from-primary via-primary/90 to-secondary p-4 shadow-xl">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="bg-white/20 backdrop-blur-sm rounded-full p-2.5 shadow-lg">
              <User className="w-6 h-6 text-white" />
            </div>
            <div className="text-white">
              <p className="text-lg font-bold">{profile?.full_name || "Cashier"}</p>
              <p className="text-sm opacity-90 flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                {user?.email || "System Cashier"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2">
              <Badge variant="secondary" className="bg-white/20 text-white">
                {pendingOrders.length} Pending
              </Badge>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg px-3 py-2">
              <Select 
                value={selectedBranch} 
                onValueChange={(value) => {
                  setSelectedBranch(value);
                  setSelectedTableId("");
                }}
              >
                <SelectTrigger className="w-[180px] border-white/20 text-white bg-transparent">
                  <Store className="w-4 h-4 mr-2" />
                  <SelectValue placeholder="Select Branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((branch) => (
                    <SelectItem key={branch.id} value={branch.id}>
                      {branch.branch_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <NotificationCenter />
            
            <Button
              variant="secondary"
              size="sm"
              onClick={signOut}
              className="gap-2 bg-white/20 hover:bg-white/30 text-white border-0 shadow-lg"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT - Split into two sections */}
      <div className="flex flex-1 overflow-hidden gap-2 p-2">
        
        {/* LEFT SIDE: Menu and Order Creation */}
        <div className="flex-1 flex flex-col gap-2">
          {/* SEARCH */}
          <div className="bg-muted/50 p-3 rounded-lg border border-border">
            <div className="flex items-center gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search menu items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background"
                />
              </div>
              <Badge variant="outline" className="whitespace-nowrap">
                {menuItems.length} Items Available
              </Badge>
            </div>
          </div>

          {/* MENU */}
          <div className="flex-1 overflow-auto p-4 bg-card rounded-lg shadow-lg border border-border/50">
            {searchQuery ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredItems.map(item => (
                  <MenuItemCard 
                    key={item.id} 
                    item={item}
                    category={categories.find(c => c.id === item.category_id)}
                    onSelect={handleItemSelect}
                  />
                ))}
              </div>
            ) : (
              categories.map(cat => {
                const categoryItems = itemsByCategory[cat.id] || [];
                if (categoryItems.length === 0) return null;
                
                return (
                  <div key={cat.id} className="mb-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className="w-1 h-8 rounded-full"
                        style={{ backgroundColor: cat.color || "#3059eb" }}
                      />
                      <h2 className="text-2xl font-bold text-foreground">{cat.name}</h2>
                      <Badge variant="secondary" className="bg-muted text-foreground">
                        {categoryItems.length} items
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {categoryItems.map((item: any) => (
                        <MenuItemCard 
                          key={item.id} 
                          item={item}
                          category={cat}
                          onSelect={handleItemSelect}
                        />
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT SIDE: Order Panel and Pending Orders */}
        <div className="w-full lg:w-[450px] flex-shrink-0 flex flex-col gap-2">
          {/* ORDER PANEL */}
          <div className="h-[50%] bg-card rounded-lg shadow-lg border border-border/50 overflow-hidden">
            <OrderPanel
              items={orderItems}
              onRemoveItem={handleRemoveItem}
              onCheckout={handleCheckout}
              onClearOrder={handleClear}
            />
          </div>

          {/* PENDING ORDERS - VERIFICATION SECTION */}
          <div className="h-[50%] bg-card rounded-lg shadow-lg border border-border/50 overflow-hidden">
            <div className="px-4 py-3 bg-gradient-to-r from-yellow-50 to-orange-50 border-b border-yellow-200">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-yellow-600" />
                  <h3 className="font-bold text-gray-900">Pending Verifications</h3>
                </div>
                <Badge className="bg-yellow-500 text-white border-0 px-3 py-1">
                  {pendingOrders.length} orders
                </Badge>
              </div>
            </div>
            
            <ScrollArea className="h-[calc(100%-60px)] p-4">
              {pendingLoading ? (
                <div className="flex items-center justify-center h-full">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                </div>
              ) : pendingOrders.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="p-4 bg-gray-100 rounded-full mb-3">
                    <Bell className="w-10 h-10 text-gray-400" />
                  </div>
                  <p className="text-gray-500 font-medium">No pending orders</p>
                  <p className="text-sm text-gray-400">Waiting for customer orders</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingOrders.map((order) => (
                    <Card 
                      key={order.id} 
                      className="p-4 hover:shadow-lg transition-all duration-300 border-l-4 border-l-yellow-500 bg-white"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-lg font-bold text-gray-900">#{order.order_number}</span>
                            <Badge variant="outline" className="text-xs capitalize">
                              {order.order_type?.replace('_', ' ')}
                            </Badge>
                          </div>
                          {order.customer_name && (
                            <p className="text-sm text-gray-600">Customer: {order.customer_name}</p>
                          )}
                          {order.table_number && (
                            <p className="text-xs text-gray-500">Table: {order.table_number}</p>
                          )}
                          <p className="text-sm text-gray-500 mt-1">
                            {order.order_items?.length || 0} items
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary">Rs. {order.total_amount?.toFixed(2)}</p>
                          <Button
                            size="sm"
                            onClick={() => openVerifyDialog(order)}
                            className="mt-2 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                          >
                            <CheckCircle className="w-3 h-3 mr-1" />
                            Verify
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        </div>
      </div>

      {/* CHECKOUT DIALOG */}
      <Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader className="bg-gradient-to-r from-primary to-secondary/80 -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
            <DialogTitle className="text-white text-2xl flex items-center gap-2">
              <Receipt className="w-6 h-6" />
              Complete Order
            </DialogTitle>
            <DialogDescription className="text-white/80">
              Review and confirm your order details
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Branch Selection */}
            <div className="space-y-3 bg-muted/30 p-4 rounded-lg border border-border">
              <Label className="text-sm font-semibold flex items-center gap-2">
                <Store className="w-4 h-4 text-primary" />
                Branch
              </Label>
              <div className="font-medium text-foreground">
                {branches.find(b => b.id === selectedBranch)?.branch_name || "No branch selected"}
              </div>
            </div>

            <Separator />

            {/* Customer Lookup */}
            <div className="space-y-3 bg-muted/30 p-4 rounded-lg border border-border">
              <Label className="text-sm font-semibold flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Customer Lookup (Optional)
              </Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter phone number"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="flex-1"
                />
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={() => {
                    if (customerPhone) {
                      toast.info("Customer lookup feature coming soon");
                    }
                  }}
                >
                  <Search className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <Separator />

            {/* Order Type */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Order Type</Label>
              <RadioGroup value={orderType} onValueChange={(v: any) => setOrderType(v)}>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: "dine_in", label: "Dine In", icon: Users },
                    { value: "takeaway", label: "Takeaway", icon: Package },
                    { value: "drive_thru", label: "Drive Thru", icon: Car },
                    { value: "delivery", label: "Delivery", icon: Truck },
                  ].map(({ value, label, icon: Icon }) => (
                    <div key={value} className="flex items-center space-x-2">
                      <RadioGroupItem value={value} id={value} />
                      <Label htmlFor={value} className="cursor-pointer flex items-center gap-2 capitalize">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </div>

            {/* Table Selection for Dine In */}
            {orderType === "dine_in" && (
              <div className="space-y-3 bg-muted/30 p-4 rounded-lg border border-border">
                <Label className="text-sm font-semibold">Select Table</Label>
                <Select 
                  value={selectedTableId} 
                  onValueChange={(value) => {
                    console.log("📋 Table selected:", value);
                    setSelectedTableId(value);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a table" />
                  </SelectTrigger>
                  <SelectContent>
                    {tables && tables.length > 0 ? (
                      tables.map((table) => {
                        const isAvailable = table.status === 'available';
                        return (
                          <SelectItem 
                            key={table.id} 
                            value={table.id}
                            disabled={!isAvailable}
                            className={!isAvailable ? 'opacity-50 cursor-not-allowed' : ''}
                          >
                            <div className="flex items-center justify-between w-full">
                              <span>
                                Table #{table.table_number} ({table.seats} {table.seats === 1 ? 'seat' : 'seats'})
                              </span>
                              <span className={`text-xs ml-2 ${isAvailable ? 'text-green-600' : 'text-red-500'}`}>
                                {isAvailable ? '✅ Available' : '🔴 Occupied'}
                              </span>
                            </div>
                          </SelectItem>
                        );
                      })
                    ) : (
                      <SelectItem value="no-tables" disabled>
                        {tablesLoading ? 'Loading tables...' : 'No tables available'}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                
                {tablesLoading && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading tables...
                  </div>
                )}
                
                {selectedTableId && selectedTableId !== "no-tables" && tables && tables.length > 0 && (
                  (() => {
                    const selectedTable = tables.find(t => t.id === selectedTableId);
                    if (!selectedTable) return null;
                    const isAvailable = selectedTable.status === 'available';
                    return (
                      <div className={`flex items-center gap-2 text-sm ${isAvailable ? 'text-green-600' : 'text-red-500'}`}>
                        {isAvailable ? (
                          <CheckCircle className="w-4 h-4" />
                        ) : (
                          <AlertCircle className="w-4 h-4" />
                        )}
                        Table #{selectedTable.table_number} - {isAvailable ? 'Available' : 'Occupied'}
                      </div>
                    );
                  })()
                )}
                
                {/* Refresh button */}
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => refetchTables()}
                  className="w-full mt-2"
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh Tables
                </Button>
              </div>
            )}

            <Separator />

            {/* Payment Method */}
            <div className="space-y-3">
              <Label className="text-sm font-semibold">Payment Method</Label>
              <RadioGroup value={paymentMethod} onValueChange={(v: any) => setPaymentMethod(v)}>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: "cash", label: "Cash", icon: Coins },
                    { value: "easypaisa", label: "Easypaisa", icon: Smartphone },
                    { value: "card", label: "Card", icon: CreditCard },
                  ].map(({ value, label, icon: Icon }) => (
                    <div key={value} className="flex items-center space-x-2">
                      <RadioGroupItem value={value} id={value} />
                      <Label htmlFor={value} className="cursor-pointer flex items-center gap-2 capitalize">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                        {label}
                      </Label>
                    </div>
                  ))}
                </div>
              </RadioGroup>
            </div>

            <Separator />

            {/* Order Summary */}
            <div className="bg-muted/30 p-4 rounded-lg border border-border">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">Rs. {calculateTotals().subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax (16%)</span>
                  <span className="font-medium">Rs. {calculateTotals().tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">Rs. {calculateTotals().total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setCheckoutOpen(false)} 
              className="border-destructive text-destructive hover:bg-destructive/10"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button 
              onClick={confirmCheckout} 
              className="bg-gradient-to-r from-primary to-secondary text-white hover:shadow-lg transition-all duration-300"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm Order
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* VERIFY ORDER DIALOG */}
      <Dialog open={isVerifyDialogOpen} onOpenChange={setIsVerifyDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader className="bg-gradient-to-r from-green-500 to-emerald-500 -mx-6 -mt-6 px-6 py-4 rounded-t-lg">
            <DialogTitle className="text-white text-2xl flex items-center gap-2">
              <CheckCircle className="w-6 h-6" />
              Verify Order
            </DialogTitle>
            <DialogDescription className="text-white/80">
              Confirm payment and send order to kitchen
            </DialogDescription>
          </DialogHeader>

          {selectedPendingOrder && (
            <div className="space-y-6 py-4">
              {/* Order Details */}
              <div className="bg-muted/30 p-4 rounded-lg border border-border">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-lg font-bold">Order #{selectedPendingOrder.order_number}</span>
                  <Badge variant="outline" className="capitalize">
                    {selectedPendingOrder.order_type?.replace('_', ' ')}
                  </Badge>
                </div>
                {selectedPendingOrder.customer_name && (
                  <p className="text-sm text-muted-foreground">Customer: {selectedPendingOrder.customer_name}</p>
                )}
                {selectedPendingOrder.table_number && (
                  <p className="text-sm text-muted-foreground">Table: {selectedPendingOrder.table_number}</p>
                )}
                <p className="text-sm text-muted-foreground">Items: {selectedPendingOrder.order_items?.length || 0}</p>
                <p className="text-xl font-bold text-primary mt-2">Total: Rs. {selectedPendingOrder.total_amount?.toFixed(2)}</p>
              </div>

              {/* Payment Method Selection */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold">Payment Method</Label>
                <RadioGroup value={verifyPaymentMethod} onValueChange={(v: any) => setVerifyPaymentMethod(v)}>
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { value: "cash", label: "Cash", icon: Coins },
                      { value: "easypaisa", label: "Easypaisa", icon: Smartphone },
                      { value: "card", label: "Card", icon: CreditCard },
                    ].map(({ value, label, icon: Icon }) => (
                      <div key={value} className="flex items-center space-x-2">
                        <RadioGroupItem value={value} id={`verify-${value}`} />
                        <Label htmlFor={`verify-${value}`} className="cursor-pointer flex items-center gap-2 capitalize">
                          <Icon className="w-4 h-4 text-muted-foreground" />
                          {label}
                        </Label>
                      </div>
                    ))}
                  </div>
                </RadioGroup>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-3 rounded-lg">
                <p className="text-sm text-yellow-800 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>By verifying this order, you confirm that payment has been received and the order will be sent to the kitchen.</span>
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsVerifyDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleVerifyOrder}
              disabled={isVerifying}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm & Send to Kitchen
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* RECEIPT */}
      {lastOrder && (
        <div className="hidden">
          <ReceiptPrint
            ref={receiptRef}
            orderNumber={lastOrder.orderNumber}
            orderType={lastOrder.orderType}
            items={lastOrder.items}
            subtotal={lastOrder.subtotal}
            tax={lastOrder.tax}
            total={lastOrder.total}
            paymentMethod={lastOrder.paymentMethod}
            cashierName={lastOrder.cashierName}
            customerName={lastOrder.customerName}
          />
        </div>
      )}
    </div>
  );
};

// Menu Item Card Component
function MenuItemCard({ item, category, onSelect }: any) {
  const handleAddToOrder = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSelect(item);
  };

  const displayPrice = item.price || item.base_price || item.unit_price || 0;

  return (
    <Card className="overflow-hidden transition-all duration-300 hover:shadow-xl hover:scale-[1.02] border-border/50 bg-card">
      <div onClick={() => onSelect(item)}>
        {item.image_url ? (
          <div className="relative h-40 overflow-hidden">
            <img
              src={item.image_url}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-110"
            />
            {category && (
              <Badge 
                className="absolute top-2 right-2 shadow-lg"
                style={{ backgroundColor: category.color || "#3059eb" }}
              >
                {category.name}
              </Badge>
            )}
            <Badge
              className="absolute bottom-2 right-2 text-lg px-3 py-1 shadow-lg"
              style={{ backgroundColor: category?.color || "#3059eb" }}
            >
              Rs. {displayPrice}
            </Badge>
          </div>
        ) : (
          <div className="relative h-40 bg-gradient-to-br from-muted to-muted/50 flex items-center justify-center">
            <span className="text-6xl">
              {item.name?.toLowerCase().includes("pizza") ? "🍕" :
               item.name?.toLowerCase().includes("burger") ? "🍔" :
               item.name?.toLowerCase().includes("coffee") ? "☕" :
               item.name?.toLowerCase().includes("tea") ? "🍵" : "🍽️"}
            </span>
            {category && (
              <Badge 
                className="absolute top-2 right-2 shadow-lg"
                style={{ backgroundColor: category.color || "#3059eb" }}
              >
                {category.name}
              </Badge>
            )}
          </div>
        )}
        
        <div className="p-4">
          <h3 className="font-semibold text-base text-foreground line-clamp-1">
            {item.name}
          </h3>
          {item.description && (
            <p className="text-xs text-muted-foreground line-clamp-1 mt-1">
              {item.description}
            </p>
          )}
        </div>
      </div>
      
      <div className="px-4 pb-4">
        <Button 
          onClick={handleAddToOrder}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:shadow-xl transition-all duration-300"
          size="sm"
          type="button"
        >
          Add to Order
        </Button>
      </div>
    </Card>
  );
}

export default POS;