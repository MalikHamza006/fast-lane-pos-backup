import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Shield, Clock, User, Activity } from "lucide-react";
import { format } from "date-fns";

export function RoleChangeAuditTrail() {
  const { data: auditLogs = [], isLoading } = useQuery({
    queryKey: ["role-change-audit"],
    queryFn: async () => {
      const { data: logs, error } = await supabase
        .from("role_change_audit")
        .select(`
          *,
          target_profile:profiles!role_change_audit_target_user_id_fkey(full_name, employee_id),
          changed_by_profile:profiles!role_change_audit_changed_by_fkey(full_name, employee_id)
        `)
        .order("changed_at", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return logs;
    },
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Activity className="h-6 w-6 text-primary" />
          <div>
            <CardTitle>Role Change Audit Trail</CardTitle>
            <CardDescription>
              Complete history of all role assignments and removals
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading audit logs...</div>
        ) : auditLogs.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">No role changes recorded yet</div>
        ) : (
          <ScrollArea className="h-[600px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Target User</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Changed By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <div className="text-sm">
                          <div>{format(new Date(log.changed_at), "MMM dd, yyyy")}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(log.changed_at), "HH:mm:ss")}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <div className="font-medium">{log.target_profile?.full_name || "Unknown"}</div>
                          <div className="text-xs text-muted-foreground font-mono">
                            {log.target_profile?.employee_id}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={
                          log.role === 'admin' ? 'destructive' : 
                          log.role === 'manager' ? 'default' : 
                          'secondary'
                        }
                        className="gap-1"
                      >
                        <Shield className="h-3 w-3" />
                        {log.role}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={log.action === 'assigned' ? 'default' : 'outline'}
                        className={log.action === 'assigned' ? 'bg-success' : ''}
                      >
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="font-medium">{log.changed_by_profile?.full_name || "System"}</div>
                        <div className="text-xs text-muted-foreground">
                          {log.changed_by_profile?.employee_id}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
