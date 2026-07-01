import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Navigate, Link } from "react-router-dom";
import Button from '@/components/Button';
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { 
  Loader2, 
  Shield, 
  Activity, 
  UserCheck, 
  Key, 
  History, 
  TrendingUp, 
  Receipt, 
  MessageSquare, 
  Mail, 
  Globe, 
  GitBranch, 
  Users, 
  Layers, 
  Lock, 
  ShieldCheck, 
  Database,
  Home,
  LogOut
} from "lucide-react";
import { useState, useEffect } from "react";
import { useLogout } from "@/hooks/useLogout";

/* DASHBOARDS */
import { FeedbackDashboard } from "@/components/manager/FeedbackDashboard";
import { EmailReports } from "@/components/manager/EmailReports";
import { CurrencySettings } from "@/components/manager/CurrencySettings";
import { BranchManagement } from "@/components/manager/BranchManagement";
import { EmployeeManagement } from "@/components/manager/EmployeeManagement";
import { EmployeeAnalytics } from "@/components/manager/EmployeeAnalytics";
import { TaxReports } from "@/components/manager/TaxReports";
import { ModernKPIDashboard } from "@/components/manager/ModernKPIDashboard";
import { FinancialReports } from "@/components/manager/FinancialReports";
import { SecurityMonitoring } from "@/components/manager/SecurityMonitoring";
import { TwoFactorAuth } from "@/components/manager/TwoFactorAuth";
import { DataRetention } from "@/components/manager/DataRetention";
import { UserRolesManagement } from "@/components/manager/UserRolesManagement";
import { CategoriesCRUD } from "@/components/manager/CategoriesCRUD";
import { RoleChangeAuditTrail } from "@/components/manager/RoleChangeAuditTrail";
import { PermissionsMatrix } from "@/components/manager/PermissionsMatrix";
import { SetupWizard } from "@/components/SetupWizard";

export default function Admin() {
  const { adminUser, loading: adminLoading } = useAdminAuth();
  const { logout } = useLogout();
  const [showSetupWizard, setShowSetupWizard] = useState(false);
  const [activeTab, setActiveTab] = useState("kpi");
  const [branchExists, setBranchExists] = useState<boolean | null>(null);
  const [setupCompleted, setSetupCompleted] = useState<boolean>(() => {
    // Check localStorage to see if setup was already completed
    return localStorage.getItem('admin_setup_completed') === 'true';
  });

  /* ---------------- BRANCH CHECK WITH BETTER HANDLING ---------------- */
  const { data: branchCount = 0, refetch: refetchBranchCount } = useQuery({
    queryKey: ["branch-count"],
    queryFn: async () => {
      try {
        const { count, error } = await supabase
          .from("branches")
          .select("*", { count: "exact", head: true });

        if (error) {
          console.error("Error fetching branch count:", error);
          throw error;
        }
        const hasBranches = (count || 0) > 0;
        setBranchExists(hasBranches);
        
        // If branches exist, mark setup as completed
        if (hasBranches) {
          localStorage.setItem('admin_setup_completed', 'true');
          setSetupCompleted(true);
        }
        
        return count || 0;
      } catch (error) {
        console.error("Branch check failed:", error);
        setBranchExists(false);
        return 0;
      }
    },
    enabled: !!adminUser,
    retry: 1,
  });

  // Check if setup should show - ONLY if branches don't exist AND setup not completed
  useEffect(() => {
    if (adminUser && branchCount === 0 && !setupCompleted) {
      setShowSetupWizard(true);
    } else {
      setShowSetupWizard(false);
    }
  }, [adminUser, branchCount, setupCompleted]);

  // Listen for branch creation/update events
  useEffect(() => {
    const channel = supabase
      .channel('branch-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'branches'
        },
        () => {
          // Refetch branch count when any branch change occurs
          refetchBranchCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refetchBranchCount]);

  /* ---------------- LOADING ---------------- */
  if (adminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-primary" />
          <p className="text-muted-foreground font-medium">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return <Navigate to="/auth" replace />;
  }

  const tabOptions = [
    { value: "kpi", label: "KPI Dashboard", category: "Overview", icon: Activity },
    { value: "feedback", label: "Feedback Overview", category: "Overview", icon: MessageSquare },
    
    { value: "roles", label: "Roles Management", category: "Access Control", icon: UserCheck },
    { value: "permissions", label: "Permissions Matrix", category: "Access Control", icon: Key },
    { value: "audit", label: "Role Audit Trail", category: "Access Control", icon: History },
    
    { value: "branches", label: "Branch Locations", category: "Operations", icon: GitBranch },
    { value: "employees", label: "Employee List", category: "Operations", icon: Users },
    { value: "performance", label: "Staff Performance", category: "Operations", icon: TrendingUp },
    { value: "categories", label: "Menu Categories", category: "Operations", icon: Layers },
    
    { value: "financial", label: "Financial Reports", category: "Settings & Billing", icon: Receipt },
    { value: "tax", label: "Tax Reporting", category: "Settings & Billing", icon: Receipt },
    { value: "currency", label: "Currency Settings", category: "Settings & Billing", icon: Globe },
    { value: "email", label: "Email Reports", category: "Settings & Billing", icon: Mail },
    
    { value: "security", label: "Security Logs", category: "Security & Data", icon: Lock },
    { value: "2fa", label: "2FA Settings", category: "Security & Data", icon: ShieldCheck },
    { value: "retention", label: "Data Retention", category: "Security & Data", icon: Database },
  ];

  const categories = ["Overview", "Access Control", "Operations", "Settings & Billing", "Security & Data"];

  /* ---------------- UI ---------------- */
  return (
    <>
      <SetupWizard
        open={showSetupWizard}
        onComplete={() => {
          setShowSetupWizard(false);
          // Mark setup as completed
          localStorage.setItem('admin_setup_completed', 'true');
          setSetupCompleted(true);
          refetchBranchCount(); // Refresh branch count after setup
        }}
      />

      <div className="min-h-screen bg-background flex flex-col">
        {/* HEADER */}
        <header className="border-b bg-card/60 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-foreground">Admin Control Panel</h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Welcome, <span className="font-semibold text-foreground">{adminUser.full_name}</span> ({adminUser.role})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 self-end sm:self-center">
              <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full">
                {adminUser.permissions.length} Permissions
              </span>
              <Link to="/">
                <Button size="sm" variant="outline" className="text-xs h-9 gap-1.5 hover-lift">
                  <Home className="w-3.5 h-3.5" />
                  Back to Store
                </Button>
              </Link>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={logout}
                className="text-xs h-9 gap-1.5 hover-lift border-red-200 hover:border-red-400 hover:bg-red-50 hover:text-red-600 transition-all duration-200 text-red-500"
              >
                <LogOut className="w-3.5 h-3.5" />
                Logout
              </Button>
            </div>
          </div>
        </header>

        {/* TABS CONTAINER */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col md:flex-row">
          {/* SIDEBAR */}
          <aside className="w-full md:w-64 border-r bg-card/45 backdrop-blur-sm p-4 flex flex-col gap-4 flex-shrink-0">
            {/* Mobile Navigation Dropdown */}
            <div className="md:hidden w-full">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                Navigate System Panel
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
            <TabsList className="hidden md:flex flex-col h-auto bg-transparent border-0 p-0 m-0 gap-6 w-full items-stretch">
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
          </aside>

          {/* CONTENT SECTION */}
          <main className="flex-1 p-6 bg-muted/20">
            <div className="max-w-7xl mx-auto h-full min-h-[500px]">
              <TabsContent value="kpi" className="mt-0 outline-none"><ModernKPIDashboard /></TabsContent>
              <TabsContent value="roles" className="mt-0 outline-none"><UserRolesManagement /></TabsContent>
              <TabsContent value="permissions" className="mt-0 outline-none"><PermissionsMatrix /></TabsContent>
              <TabsContent value="audit" className="mt-0 outline-none"><RoleChangeAuditTrail /></TabsContent>
              <TabsContent value="financial" className="mt-0 outline-none"><FinancialReports /></TabsContent>
              <TabsContent value="tax" className="mt-0 outline-none"><TaxReports /></TabsContent>
              <TabsContent value="feedback" className="mt-0 outline-none"><FeedbackDashboard /></TabsContent>
              <TabsContent value="email" className="mt-0 outline-none"><EmailReports /></TabsContent>
              <TabsContent value="currency" className="mt-0 outline-none"><CurrencySettings /></TabsContent>
              <TabsContent value="branches" className="mt-0 outline-none"><BranchManagement /></TabsContent>
              <TabsContent value="employees" className="mt-0 outline-none"><EmployeeManagement /></TabsContent>
              <TabsContent value="performance" className="mt-0 outline-none"><EmployeeAnalytics /></TabsContent>
              <TabsContent value="categories" className="mt-0 outline-none"><CategoriesCRUD /></TabsContent>
              <TabsContent value="security" className="mt-0 outline-none"><SecurityMonitoring /></TabsContent>
              <TabsContent value="2fa" className="mt-0 outline-none"><TwoFactorAuth /></TabsContent>
              <TabsContent value="retention" className="mt-0 outline-none"><DataRetention /></TabsContent>
            </div>
          </main>
        </Tabs>
      </div>
    </>
  );
}