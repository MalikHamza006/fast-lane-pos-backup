import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

export default function PayrollDashboard() {
  const { user, loading: authLoading } = useAuth();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [checkComplete, setCheckComplete] = useState(false);
  const [debugInfo, setDebugInfo] = useState<any>({});

  useEffect(() => {
    const checkRole = async () => {
      console.log("🔍 Payroll - Starting role check...");
      console.log("🔍 Payroll - User:", user?.id);
      console.log("🔍 Payroll - Auth loading:", authLoading);
      
      if (!user) {
        console.log("❌ Payroll - No user found");
        setHasAccess(false);
        setCheckComplete(true);
        setDebugInfo({ error: "No user" });
        return;
      }

      try {
        console.log("🔍 Payroll - Fetching profile for user:", user.id);
        
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role, full_name, employee_id")
          .eq("id", user.id)
          .maybeSingle();
        
        if (error) {
          console.error("❌ Payroll - Error fetching profile:", error);
          setHasAccess(false);
          setCheckComplete(true);
          setDebugInfo({ error: error.message, profile: null });
          return;
        }
        
        console.log("✅ Payroll - Profile data:", profile);
        
        if (!profile) {
          console.log("❌ Payroll - No profile found for user");
          setHasAccess(false);
          setCheckComplete(true);
          setDebugInfo({ error: "No profile", profile: null });
          return;
        }
        
        console.log("✅ Payroll - User role from profile:", profile.role);
        
        const hasRole = profile.role === 'manager' || profile.role === 'admin';
        console.log(`✅ Payroll - Has role (manager/admin): ${hasRole}`);
        
        setHasAccess(hasRole);
        setCheckComplete(true);
        setDebugInfo({ 
          role: profile.role, 
          hasRole: hasRole,
          full_name: profile.full_name,
          employee_id: profile.employee_id
        });
      } catch (error) {
        console.error("❌ Payroll - Unexpected error:", error);
        setHasAccess(false);
        setCheckComplete(true);
        setDebugInfo({ error: "Unexpected error", details: error });
      }
    };

    if (!authLoading) {
      checkRole();
    }
  }, [user, authLoading]);

  // Show loading while checking role
  if (authLoading || !checkComplete) {
    console.log("⏳ Payroll - Loading state (auth:", authLoading, "checkComplete:", checkComplete, ")");
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  console.log("🔍 Payroll - Final check - hasAccess:", hasAccess, "user:", !!user);

  // Only redirect after role check is complete
  if (!user) {
    console.log("❌ Payroll - No user, redirecting to auth");
    return <Navigate to="/auth" replace />;
  }

  // hasAccess is now definitely true or false (not null)
  if (hasAccess === false) {
    console.log("❌ Payroll - Access denied, redirecting to home");
    console.log("📊 Payroll - Debug info:", debugInfo);
    return <Navigate to="/" replace />;
  }

  console.log("✅ Payroll - Rendering dashboard with user:", user.id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
      <div className="container mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-4xl font-bold text-primary mb-4">✅ Payroll Dashboard</h1>
          <p className="text-lg text-muted-foreground mb-4">
            Welcome to the Payroll Dashboard!
          </p>
          
          {/* Debug Information */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
            <h3 className="font-semibold text-blue-800 mb-2">Debug Information:</h3>
            <pre className="text-sm text-blue-700 whitespace-pre-wrap">
              {JSON.stringify(debugInfo, null, 2)}
            </pre>
            <p className="text-sm text-blue-700 mt-2">
              User ID: {user.id}
            </p>
            <p className="text-sm text-blue-700">
              Has Access: {String(hasAccess)}
            </p>
          </div>
          
          <div className="bg-green-100 border border-green-400 rounded-lg p-4">
            <p className="text-green-800 font-semibold">
              ✅ This page is working correctly!
            </p>
            <p className="text-green-700 text-sm mt-2">
              If you can see this, the role check passed and the page rendered.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}