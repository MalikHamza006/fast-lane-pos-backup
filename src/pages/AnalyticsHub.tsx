import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

export default function AnalyticsHub() {
  const { user, loading: authLoading } = useAuth();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [checkComplete, setCheckComplete] = useState(false);
  const [debugInfo, setDebugInfo] = useState<any>({});

  useEffect(() => {
    const checkRole = async () => {
      console.log("🔍 Analytics - Starting role check...");
      console.log("🔍 Analytics - User:", user?.id);
      console.log("🔍 Analytics - Auth loading:", authLoading);
      
      if (!user) {
        console.log("❌ Analytics - No user found");
        setHasAccess(false);
        setCheckComplete(true);
        setDebugInfo({ error: "No user" });
        return;
      }

      try {
        console.log("🔍 Analytics - Fetching profile for user:", user.id);
        
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("role, full_name, employee_id")
          .eq("id", user.id)
          .maybeSingle();
        
        if (error) {
          console.error("❌ Analytics - Error fetching profile:", error);
          setHasAccess(false);
          setCheckComplete(true);
          setDebugInfo({ error: error.message, profile: null });
          return;
        }
        
        console.log("✅ Analytics - Profile data:", profile);
        
        if (!profile) {
          console.log("❌ Analytics - No profile found for user");
          setHasAccess(false);
          setCheckComplete(true);
          setDebugInfo({ error: "No profile", profile: null });
          return;
        }
        
        console.log("✅ Analytics - User role from profile:", profile.role);
        
        const hasRole = profile.role === 'manager' || profile.role === 'admin';
        console.log(`✅ Analytics - Has role (manager/admin): ${hasRole}`);
        
        setHasAccess(hasRole);
        setCheckComplete(true);
        setDebugInfo({ 
          role: profile.role, 
          hasRole: hasRole,
          full_name: profile.full_name,
          employee_id: profile.employee_id
        });
      } catch (error) {
        console.error("❌ Analytics - Unexpected error:", error);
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
    console.log("⏳ Analytics - Loading state (auth:", authLoading, "checkComplete:", checkComplete, ")");
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  console.log("🔍 Analytics - Final check - hasAccess:", hasAccess, "user:", !!user);

  // Only redirect after role check is complete
  if (!user) {
    console.log("❌ Analytics - No user, redirecting to auth");
    return <Navigate to="/auth" replace />;
  }

  if (hasAccess === false) {
    console.log("❌ Analytics - Access denied, redirecting to home");
    console.log("📊 Analytics - Debug info:", debugInfo);
    return <Navigate to="/" replace />;
  }

  console.log("✅ Analytics - Rendering dashboard with user:", user.id);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background p-8">
      <div className="container mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <h1 className="text-4xl font-bold text-primary mb-4">✅ Analytics Hub</h1>
          <p className="text-lg text-muted-foreground mb-4">
            Welcome to the Analytics Hub!
          </p>
          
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
          </div>
        </div>
      </div>
    </div>
  );
}