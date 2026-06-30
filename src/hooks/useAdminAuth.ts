import { useEffect, useState } from "react";
import { useAuth } from "./useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface AdminUser {
  id: string;
  email: string;
  role: 'admin' | 'super_admin' | 'manager';
  full_name: string;
  permissions: string[];
}

export function useAdminAuth() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const checkAdminAccess = async () => {
      if (!user) {
        setLoading(false);
        setHasAccess(false);
        setAdminUser(null);
        return;
      }

      try {
        // Get user profile with role
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (error) {
          console.error('Error fetching profile:', error);
          setHasAccess(false);
          setLoading(false);
          return;
        }

        // Check if user has admin role
        const isAdmin = profile?.role === 'admin' || 
                       profile?.role === 'super_admin' || 
                       profile?.role === 'manager';

        if (!isAdmin) {
          toast.error('Access denied. Admin privileges required.');
          setHasAccess(false);
          setLoading(false);
          return;
        }

        // Get user permissions
        const { data: permissionsData } = await supabase
          .from('user_permissions')
          .select('permission')
          .eq('user_id', user.id);

        const permissionList = permissionsData?.map(p => p.permission) || [];

        // Build admin user object
        const adminUserData: AdminUser = {
          id: user.id,
          email: user.email || '',
          role: profile.role,
          full_name: profile.full_name || user.user_metadata?.full_name || 'Admin User',
          permissions: permissionList,
        };

        setAdminUser(adminUserData);
        setHasAccess(true);
      } catch (error) {
        console.error('Admin auth error:', error);
        setHasAccess(false);
      } finally {
        setLoading(false);
      }
    };

    if (!authLoading) {
      checkAdminAccess();
    }
  }, [user, authLoading]);

  // Check if user has specific permission
  const hasPermission = (permission: string): boolean => {
    if (!adminUser) return false;
    
    // Super admin has all permissions
    if (adminUser.role === 'super_admin') return true;
    
    return adminUser.permissions.includes(permission);
  };

  // Check if user has any of the specified permissions
  const hasAnyPermission = (permissions: string[]): boolean => {
    if (!adminUser) return false;
    if (adminUser.role === 'super_admin') return true;
    return permissions.some(p => adminUser.permissions.includes(p));
  };

  // Check if user has all specified permissions
  const hasAllPermissions = (permissions: string[]): boolean => {
    if (!adminUser) return false;
    if (adminUser.role === 'super_admin') return true;
    return permissions.every(p => adminUser.permissions.includes(p));
  };

  return {
    adminUser,
    loading: loading || authLoading,
    hasAccess,
    isAdmin: hasAccess,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    logout: signOut,
    user,
  };
}