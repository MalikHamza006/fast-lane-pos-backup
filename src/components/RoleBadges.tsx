import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Shield } from "lucide-react";

interface RoleBadgesProps {
  userId: string | undefined;
}

export function RoleBadges({ userId }: RoleBadgesProps) {
  const { data: roles = [] } = useQuery({
    queryKey: ["user-roles", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId);
      
      if (error) throw error;
      return data.map(r => r.role);
    },
    enabled: !!userId,
  });

  if (!roles.length) return null;

  return (
    <div className="flex gap-1">
      {roles.map((role) => (
        <Badge 
          key={role} 
          variant={role === 'admin' ? 'destructive' : role === 'manager' ? 'default' : 'secondary'}
          className="gap-1 text-xs"
        >
          <Shield className="h-3 w-3" />
          {role}
        </Badge>
      ))}
    </div>
  );
}
