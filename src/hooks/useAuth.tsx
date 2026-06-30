// src/hooks/useAuth.ts
import { useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation } from "react-router-dom";

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let isMounted = true;

    const handleAuth = async (session: Session | null) => {
      if (!isMounted) return;

      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);

      if (!session?.user) {
        setUserRole(null);
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", session.user.id)
        .single();

      if (error) {
        console.error("Profile fetch error:", error);
        setUserRole(null);
        return;
      }

      const role = profile?.role || null;
      setUserRole(role);
      console.log("🔍 useAuth - User role:", role);

      // ONLY auto-redirect if we're on the auth page or root
      // This prevents redirects when the user is manually navigating
      const shouldAutoRedirect = location.pathname === '/auth' || location.pathname === '/';
      
      if (!shouldAutoRedirect) {
        console.log("📍 useAuth - Not auto-redirecting, current path:", location.pathname);
        return;
      }

      // Redirect based on role - CHECK ADMIN FIRST
      if (role === "admin" || role === "super_admin") {
        console.log("✅ useAuth - Redirecting admin to /admin");
        navigate("/admin", { replace: true });
      } else if (role === "manager") {
        console.log("📊 useAuth - Redirecting manager to /manager");
        navigate("/manager", { replace: true });
      } else if (role) {
        console.log("🏠 useAuth - Redirecting user to /");
        navigate("/", { replace: true });
      }
    };

    // Listen auth changes
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        handleAuth(session);
      });

    // Initial session check
    supabase.auth.getSession().then(({ data: { session } }) => {
      handleAuth(session);
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [navigate, location.pathname]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  return { user, session, loading, signOut, userRole };
};