import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Navigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, Shield } from "lucide-react";
import { useState, useEffect } from "react";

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
  const [showSetupWizard, setShowSetupWizard] = useState(false);

  /* ---------------- BRANCH CHECK ---------------- */
  const { data: branchCount = 0 } = useQuery({
    queryKey: ["branch-count"],
    queryFn: async () => {
      const { count, error } = await supabase
        .from("branches")
        .select("*", { count: "exact", head: true });

      if (error) throw error;
      return count || 0;
    },
    enabled: !!adminUser,
  });

  useEffect(() => {
    if (adminUser && branchCount === 0) {
      setShowSetupWizard(true);
    }
  }, [adminUser, branchCount]);

  /* ---------------- LOADING ---------------- */
  if (adminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-[#4361EE]" />
          <p className="text-[#2B2D42] font-medium">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  if (!adminUser) {
    return <Navigate to="/auth" replace />;
  }

  /* ---------------- UI ---------------- */
  return (
    <>
      <SetupWizard
        open={showSetupWizard}
        onComplete={() => setShowSetupWizard(false)}
      />

      <div className="min-h-screen bg-[#F5F7FB]">
        {/* HEADER */}
        <div className="border-b bg-[#1a365d] p-6 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8" />
              <div>
                <h1 className="text-2xl font-bold">Admin Panel</h1>
                <p className="text-sm opacity-80">
                  Welcome, {adminUser.full_name} ({adminUser.role})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1 bg-white/20 rounded-full text-sm">
                {adminUser.permissions.length} Permissions
              </span>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="p-4">
          <Tabs defaultValue="kpi">
            <TabsList className="flex flex-wrap gap-2 bg-white border border-[#E8EDF2] p-2 rounded-xl">
              <TabsTrigger value="kpi">KPI</TabsTrigger>
              <TabsTrigger value="roles">Roles</TabsTrigger>
              <TabsTrigger value="permissions">Permissions</TabsTrigger>
              <TabsTrigger value="audit">Audit</TabsTrigger>
              <TabsTrigger value="financial">Financial</TabsTrigger>
              <TabsTrigger value="tax">Tax</TabsTrigger>
              <TabsTrigger value="feedback">Feedback</TabsTrigger>
              <TabsTrigger value="email">Email</TabsTrigger>
              <TabsTrigger value="currency">Currency</TabsTrigger>
              <TabsTrigger value="branches">Branches</TabsTrigger>
              <TabsTrigger value="employees">Employees</TabsTrigger>
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="2fa">2FA</TabsTrigger>
              <TabsTrigger value="retention">Retention</TabsTrigger>
            </TabsList>

            {/* CONTENT */}
            <TabsContent value="kpi"><ModernKPIDashboard /></TabsContent>
            <TabsContent value="roles"><UserRolesManagement /></TabsContent>
            <TabsContent value="permissions"><PermissionsMatrix /></TabsContent>
            <TabsContent value="audit"><RoleChangeAuditTrail /></TabsContent>
            <TabsContent value="financial"><FinancialReports /></TabsContent>
            <TabsContent value="tax"><TaxReports /></TabsContent>
            <TabsContent value="feedback"><FeedbackDashboard /></TabsContent>
            <TabsContent value="email"><EmailReports /></TabsContent>
            <TabsContent value="currency"><CurrencySettings /></TabsContent>
            <TabsContent value="branches"><BranchManagement /></TabsContent>
            <TabsContent value="employees"><EmployeeManagement /></TabsContent>
            <TabsContent value="performance"><EmployeeAnalytics /></TabsContent>
            <TabsContent value="categories"><CategoriesCRUD /></TabsContent>
            <TabsContent value="security"><SecurityMonitoring /></TabsContent>
            <TabsContent value="2fa"><TwoFactorAuth /></TabsContent>
            <TabsContent value="retention"><DataRetention /></TabsContent>
          </Tabs>
        </div>
      </div>
    </>
  );
}