import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, useLocation, Link } from "react-router-dom";
import { OrdersOverview } from "@/components/manager/OrdersOverview";
import { InventoryManagement } from "@/components/manager/InventoryManagement";
import { MenuManagement } from "@/components/manager/MenuManagement";
import { ComboManagement } from "@/components/manager/ComboManagement";
import { AnalyticsDashboard } from "@/components/manager/AnalyticsDashboard";
import { EmployeeManagement } from "@/components/manager/EmployeeManagement";
import { TableManagement } from "@/components/manager/TableManagement";
import { LoyaltyManagement } from "@/components/manager/LoyaltyManagement";
import { BranchManagement } from "@/components/manager/BranchManagement";
import { BulkOrderManagement } from "@/components/manager/BulkOrderManagement";
import { AdvancedReports } from "@/components/manager/AdvancedReports";
import { PromotionManagement } from "@/components/manager/PromotionManagement";
import { FinancialReports } from "@/components/manager/FinancialReports";
import { EmployeeAnalytics } from "@/components/manager/EmployeeAnalytics";
import { RecipeManagement } from "@/components/manager/RecipeManagement";
import { SmartReordering } from "@/components/manager/SmartReordering";
import { FeedbackDashboard } from "@/components/manager/FeedbackDashboard";
import { KitchenAnalytics } from "@/components/manager/KitchenAnalytics";
import { ReservationManagement } from "@/components/manager/ReservationManagement";
import { DeliveryManagement } from "@/components/manager/DeliveryManagement";
import { QRCodeGenerator } from "@/components/manager/QRCodeGenerator";
import { SupplierManagement } from "@/components/manager/SupplierManagement";
import { ShiftScheduling } from "@/components/manager/ShiftScheduling";
import { TaxReports } from "@/components/manager/TaxReports";
import { KPIDashboard } from "@/components/manager/KPIDashboard";
import { ModernKPIDashboard } from "@/components/manager/ModernKPIDashboard";
import { SecurityMonitoring } from "@/components/manager/SecurityMonitoring";
import { TwoFactorAuth } from "@/components/manager/TwoFactorAuth";
import { DataRetention } from "@/components/manager/DataRetention";
import { UserRolesManagement } from "@/components/manager/UserRolesManagement";
import { CategoriesCRUD } from "@/components/manager/CategoriesCRUD";
import { AttendanceManagement } from "@/components/manager/AttendanceManagement";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { 
  Loader2, 
  LayoutDashboard, 
  BarChart3, 
  TrendingUp, 
  ShoppingCart, 
  Utensils, 
  ClipboardList, 
  Calendar, 
  Truck, 
  QrCode, 
  Layers, 
  BookOpen, 
  Package, 
  Users, 
  Clock, 
  CalendarDays, 
  FileText, 
  Coins, 
  FileSpreadsheet, 
  MessageSquare, 
  GitBranch, 
  Key, 
  Lock, 
  ShieldCheck, 
  Database,
  Home,
  Heart,
  RefreshCw,
  Gift,
  LogOut
} from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { useLogout } from "@/hooks/useLogout";

export default function Manager() {
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const { logout } = useLogout();
  const [checkComplete, setCheckComplete] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);
  const [activeTab, setActiveTab] = useState("kpi");

  // CRITICAL FIX: If not on /manager, DON'T RENDER ANYTHING
  // This prevents the Manager component from interfering with sub-routes
  if (location.pathname !== '/manager') {
    console.log("📍 Manager - Not on /manager path, returning null");
    return null;
  }

  console.log("📍 Manager - Current location:", location.pathname);

  useEffect(() => {
    const checkRole = async () => {
      if (!user) {
        setCheckComplete(true);
        setHasAccess(false);
        return;
      }

      try {
        console.log("Checking role for user:", user.id);
        
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        
        if (error) {
          console.error("Error fetching profile:", error);
          setHasAccess(false);
          setCheckComplete(true);
          return;
        }
        
        if (!profile) {
          console.log("Profile not found, creating one...");
          const { error: insertError } = await supabase
            .from("profiles")
            .insert({
              id: user.id,
              full_name: user.user_metadata?.full_name || user.email || "User",
              employee_id: `EMP${user.id.slice(0, 8)}`,
              active: true,
              role: 'manager'
            });
          
          if (insertError) {
            console.error("Error creating profile:", insertError);
            setHasAccess(false);
            setCheckComplete(true);
            return;
          }
          setHasAccess(true);
          setCheckComplete(true);
          return;
        }
        
        console.log("User role:", profile?.role);
        const hasRole = profile?.role === 'manager' || profile?.role === 'admin';
        console.log("Has manager role:", hasRole);
        
        setHasAccess(hasRole);
        setCheckComplete(true);
        
        if (!hasRole) {
          toast.error("You don't have manager privileges");
        }
      } catch (error) {
        console.error("Error in role check:", error);
        setHasAccess(false);
        setCheckComplete(true);
      }
    };

    if (!authLoading) {
      checkRole();
    }
  }, [user, authLoading]);

  // Show loading state
  if (authLoading || !checkComplete) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB]">
        <Loader2 className="h-8 w-8 animate-spin text-[#4361EE]" />
      </div>
    );
  }

  // Redirect if no user
  if (!user) {
    console.log("No user, redirecting to auth");
    return <Navigate to="/auth" replace />;
  }

  // Redirect if no access
  if (!hasAccess) {
    console.log("User is not a manager, redirecting to home");
    toast.error("You don't have manager privileges");
    return <Navigate to="/" replace />;
  }

  console.log("✅ Manager dashboard rendering at:", location.pathname);

  const tabOptions = [
    { value: "kpi", label: "KPI Dashboard", category: "Overview & Analytics", icon: LayoutDashboard },
    { value: "analytics", label: "Analytics", category: "Overview & Analytics", icon: BarChart3 },
    { value: "employee-analytics", label: "Performance", category: "Overview & Analytics", icon: TrendingUp },

    { value: "orders", label: "Orders Overview", category: "Operations", icon: ShoppingCart },
    { value: "kitchen", label: "Kitchen Display", category: "Operations", icon: Utensils },
    { value: "tables", label: "Table Layouts", category: "Operations", icon: ClipboardList },
    { value: "reservations", label: "Reservations", category: "Operations", icon: Calendar },
    { value: "delivery", label: "Deliveries", category: "Operations", icon: Truck },
    { value: "qr-codes", label: "QR Code Ordering", category: "Operations", icon: QrCode },
    { value: "menu", label: "Menu Items", category: "Operations", icon: Layers },
    { value: "combos", label: "Combo Meals", category: "Operations", icon: Gift },
    { value: "recipes", label: "Recipe Book", category: "Operations", icon: BookOpen },
    { value: "promotions", label: "Promotions", category: "Operations", icon: Heart },
    { value: "loyalty", label: "Loyalty Program", category: "Operations", icon: Heart },
    { value: "bulk-orders", label: "Bulk Orders", category: "Operations", icon: Truck },

    { value: "inventory", label: "Stock Inventory", category: "Inventory & Supply", icon: Package },
    { value: "suppliers", label: "Supplier List", category: "Inventory & Supply", icon: Users },
    { value: "reordering", label: "Smart Reordering", category: "Inventory & Supply", icon: RefreshCw },

    { value: "employees", label: "Employee Accounts", category: "Staff & Shifts", icon: Users },
    { value: "attendance", label: "Attendance Logs", category: "Staff & Shifts", icon: Clock },
    { value: "shifts", label: "Shift Calendars", category: "Staff & Shifts", icon: CalendarDays },

    { value: "reports", label: "Detailed Reports", category: "Finance & Reports", icon: FileText },
    { value: "financial", label: "Financial Records", category: "Finance & Reports", icon: Coins },
    { value: "tax", label: "Tax Reports", category: "Finance & Reports", icon: FileSpreadsheet },
    { value: "feedback", label: "User Feedback", category: "Finance & Reports", icon: MessageSquare },

    { value: "branches", label: "Branch Locations", category: "System Configuration", icon: GitBranch },
    { value: "user-roles", label: "User Roles", category: "System Configuration", icon: Key },
    { value: "categories", label: "Categories", category: "System Configuration", icon: Layers },
    { value: "security", label: "Security & Auditing", category: "System Configuration", icon: Lock },
    { value: "2fa", label: "2FA Settings", category: "System Configuration", icon: ShieldCheck },
    { value: "retention", label: "Data Retention", category: "System Configuration", icon: Database },
  ];

  const categories = [
    "Overview & Analytics",
    "Operations",
    "Inventory & Supply",
    "Staff & Shifts",
    "Finance & Reports",
    "System Configuration"
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header with cleaner, premium design */}
      <header className="border-b bg-card/60 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
        <div className="container mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary shadow-sm">
              <LayoutDashboard className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground">Manager Dashboard</h1>
              <p className="text-xs text-muted-foreground mt-0.5">Operational control center</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/hr/payroll">
              <Button variant="outline" size="sm" className="text-xs h-9 hover-lift border-border hover:border-primary hover:bg-primary/5 hover:text-primary transition-all duration-200">
                Payroll
              </Button>
            </Link>
            <Link to="/support-portal">
              <Button variant="outline" size="sm" className="text-xs h-9 hover-lift border-border hover:border-primary hover:bg-primary/5 hover:text-primary transition-all duration-200">
                Support
              </Button>
            </Link>
            <Link to="/analytics-hub">
              <Button size="sm" className="text-xs h-9 bg-primary hover:bg-primary/95 text-primary-foreground shadow-sm hover-lift transition-all duration-200">
                Analytics Hub
              </Button>
            </Link>
            {/* Logout Button */}
            <Button 
              variant="outline" 
              size="sm" 
              onClick={logout}
              className="text-xs h-9 hover-lift border-red-200 hover:border-red-400 hover:bg-red-50 hover:text-red-600 transition-all duration-200 text-red-500"
            >
              <LogOut className="w-4 h-4 mr-1.5" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* TABS CONTAINER */}
      <div className="container mx-auto flex-1 flex flex-col px-4 md:px-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex-1 flex flex-col md:flex-row gap-6 py-6">
          {/* SIDEBAR */}
          <aside className="w-full md:w-64 flex-shrink-0 flex flex-col gap-4">
            {/* Mobile Dropdown */}
            <div className="md:hidden w-full">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                Operational Panels
              </label>
              <select
                value={activeTab}
                onChange={(e) => setActiveTab(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {tabOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.category} - {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Desktop Sidebar Navigation */}
            <div className="hidden md:block bg-card/45 border rounded-2xl p-4 backdrop-blur-sm shadow-premium sticky top-[95px] max-h-[calc(100vh-140px)] overflow-y-auto scrollbar-hide">
              <TabsList className="flex flex-col h-auto bg-transparent border-0 p-0 m-0 gap-5 w-full items-stretch">
                {categories.map((cat) => {
                  const catTabs = tabOptions.filter((t) => t.category === cat);
                  return (
                    <div key={cat} className="space-y-1.5">
                      <h3 className="px-3 text-2xs font-bold tracking-widest text-muted-foreground/60 uppercase select-none">
                        {cat}
                      </h3>
                      <div className="flex flex-col gap-0.5">
                        {catTabs.map((tab) => {
                          const Icon = tab.icon;
                          return (
                            <TabsTrigger
                              key={tab.value}
                              value={tab.value}
                              className="w-full justify-start px-3 py-2 text-sm rounded-lg data-[state=active]:bg-primary/10 data-[state=active]:text-primary data-[state=active]:shadow-none hover:bg-muted/40 hover:text-foreground text-muted-foreground transition-all duration-200 font-medium text-left flex items-center gap-2.5"
                            >
                              <Icon className="w-4 h-4" />
                              {tab.label}
                            </TabsTrigger>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </TabsList>
            </div>
          </aside>

          {/* MAIN CONTENT AREA */}
          <main className="flex-1 px-0">
            <div className="bg-card/30 border rounded-2xl p-6 shadow-sm min-h-[500px] h-full">

          <TabsContent value="kpi" className="space-y-6">
            <ModernKPIDashboard />
          </TabsContent>

          <TabsContent value="analytics">
            <AnalyticsDashboard />
          </TabsContent>

          <TabsContent value="tax">
            <TaxReports />
          </TabsContent>

          <TabsContent value="kitchen">
            <KitchenAnalytics />
          </TabsContent>

          <TabsContent value="reservations">
            <ReservationManagement />
          </TabsContent>

          <TabsContent value="delivery">
            <DeliveryManagement />
          </TabsContent>

          <TabsContent value="qr-codes">
            <QRCodeGenerator />
          </TabsContent>

          <TabsContent value="suppliers">
            <SupplierManagement />
          </TabsContent>

          <TabsContent value="shifts">
            <ShiftScheduling />
          </TabsContent>

          <TabsContent value="attendance">
            <AttendanceManagement />
          </TabsContent>

          <TabsContent value="orders">
            <OrdersOverview />
          </TabsContent>

          <TabsContent value="inventory">
            <InventoryManagement />
          </TabsContent>

          <TabsContent value="menu">
            <MenuManagement />
          </TabsContent>

          <TabsContent value="combos">
            <ComboManagement />
          </TabsContent>

          <TabsContent value="employees">
            <EmployeeManagement />
          </TabsContent>

          <TabsContent value="tables">
            <TableManagement />
          </TabsContent>

          <TabsContent value="loyalty">
            <LoyaltyManagement />
          </TabsContent>

          <TabsContent value="reports">
            <AdvancedReports />
          </TabsContent>

          <TabsContent value="financial">
            <FinancialReports />
          </TabsContent>

          <TabsContent value="promotions">
            <PromotionManagement />
          </TabsContent>

          <TabsContent value="branches">
            <BranchManagement />
          </TabsContent>

          <TabsContent value="bulk-orders">
            <BulkOrderManagement />
          </TabsContent>

          <TabsContent value="employee-analytics">
            <EmployeeAnalytics />
          </TabsContent>

          <TabsContent value="recipes">
            <RecipeManagement />
          </TabsContent>

          <TabsContent value="reordering">
            <SmartReordering />
          </TabsContent>

          <TabsContent value="feedback">
            <FeedbackDashboard />
          </TabsContent>

          <TabsContent value="security">
            <SecurityMonitoring />
          </TabsContent>

          <TabsContent value="2fa">
            <TwoFactorAuth />
          </TabsContent>

          <TabsContent value="retention">
            <DataRetention />
          </TabsContent>

          <TabsContent value="user-roles">
            <UserRolesManagement />
          </TabsContent>

          <TabsContent value="categories">
            <CategoriesCRUD />
          </TabsContent>
            </div>
          </main>
        </Tabs>
      </div>
    </div>
  );
}