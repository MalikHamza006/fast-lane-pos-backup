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
import { Loader2, BarChart3, LayoutDashboard } from "lucide-react";
import { toast } from "sonner";
import { useEffect, useState } from "react";

export default function Manager() {
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [checkComplete, setCheckComplete] = useState(false);
  const [hasAccess, setHasAccess] = useState(false);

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

  return (
    <div className="min-h-screen bg-[#F5F7FB]">
      {/* Header with cleaner design */}
      <div className="relative bg-white border-b border-[#E8EDF2] shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-[#4361EE] shadow-lg shadow-blue-200">
                <LayoutDashboard className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#2B2D42]">Manager Dashboard</h1>
                <p className="text-sm text-gray-500 mt-0.5">Operational control center</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to="/hr/payroll">
                <Button variant="outline" className="border-[#E8EDF2] hover:border-[#4361EE] hover:bg-[#EEF2FF] hover:text-[#4361EE] text-gray-700 transition-all duration-200">
                  Payroll
                </Button>
              </Link>
              <Link to="/support-portal">
                <Button variant="outline" className="border-[#E8EDF2] hover:border-[#4361EE] hover:bg-[#EEF2FF] hover:text-[#4361EE] text-gray-700 transition-all duration-200">
                  Support
                </Button>
              </Link>
              <Link to="/analytics-hub">
                <Button className="bg-[#4361EE] hover:bg-[#3451D1] hover:shadow-lg hover:shadow-blue-200 text-white shadow-sm shadow-blue-100 transition-all duration-200">
                  Analytics Hub
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="kpi" className="w-full space-y-6">
          {/* Tab Navigation with cleaner styling */}
          <div className="bg-white rounded-xl border border-[#E8EDF2] shadow-sm p-1.5">
            <div className="overflow-x-auto -mx-1.5 px-1.5 scrollbar-hide">
              <TabsList className="inline-flex h-auto w-full min-w-max gap-1 bg-transparent p-0">
                <TabsTrigger 
                  value="kpi" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  KPI Dashboard
                </TabsTrigger>
                <TabsTrigger 
                  value="analytics" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Analytics
                </TabsTrigger>
                <TabsTrigger 
                  value="reports" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Reports
                </TabsTrigger>
                <TabsTrigger 
                  value="financial" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Financial
                </TabsTrigger>
                <TabsTrigger 
                  value="tax" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Tax Reports
                </TabsTrigger>
                <TabsTrigger 
                  value="feedback" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Feedback
                </TabsTrigger>
                <TabsTrigger 
                  value="kitchen" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Kitchen
                </TabsTrigger>
                <TabsTrigger 
                  value="reservations" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Reservations
                </TabsTrigger>
                <TabsTrigger 
                  value="delivery" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Delivery
                </TabsTrigger>
                <TabsTrigger 
                  value="qr-codes" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  QR Codes
                </TabsTrigger>
                <TabsTrigger 
                  value="suppliers" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Suppliers
                </TabsTrigger>
                <TabsTrigger 
                  value="shifts" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Shifts
                </TabsTrigger>
                <TabsTrigger 
                  value="attendance" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Attendance
                </TabsTrigger>
                <TabsTrigger 
                  value="orders" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Orders
                </TabsTrigger>
                <TabsTrigger 
                  value="inventory" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Inventory
                </TabsTrigger>
                <TabsTrigger 
                  value="reordering" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Smart Reorder
                </TabsTrigger>
                <TabsTrigger 
                  value="recipes" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Recipes
                </TabsTrigger>
                <TabsTrigger 
                  value="menu" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Menu
                </TabsTrigger>
                <TabsTrigger 
                  value="combos" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Combos
                </TabsTrigger>
                <TabsTrigger 
                  value="promotions" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Promotions
                </TabsTrigger>
                <TabsTrigger 
                  value="employees" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Employees
                </TabsTrigger>
                <TabsTrigger 
                  value="employee-analytics" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Performance
                </TabsTrigger>
                <TabsTrigger 
                  value="tables" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Tables
                </TabsTrigger>
                <TabsTrigger 
                  value="loyalty" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Loyalty
                </TabsTrigger>
                <TabsTrigger 
                  value="branches" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Branches
                </TabsTrigger>
                <TabsTrigger 
                  value="bulk-orders" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Bulk Orders
                </TabsTrigger>
                <TabsTrigger 
                  value="user-roles" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  User Roles
                </TabsTrigger>
                <TabsTrigger 
                  value="categories" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Categories
                </TabsTrigger>
                <TabsTrigger 
                  value="security" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Security
                </TabsTrigger>
                <TabsTrigger 
                  value="2fa" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  2FA
                </TabsTrigger>
                <TabsTrigger 
                  value="retention" 
                  className="data-[state=active]:bg-[#EEF2FF] data-[state=active]:text-[#4361EE] data-[state=active]:shadow-none px-3 py-2 text-sm font-medium text-gray-600 hover:text-[#2B2D42] hover:bg-gray-50 rounded-lg transition-all"
                >
                  Data Retention
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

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
        </Tabs>
      </div>
    </div>
  );
}