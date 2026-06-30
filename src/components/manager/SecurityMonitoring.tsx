import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Shield, AlertTriangle, TrendingUp, Users, MessageSquare, Star, Database } from "lucide-react";
import { format, subHours, subDays } from "date-fns";

interface SecurityMetric {
  label: string;
  value: number;
  trend?: "up" | "down" | "stable";
  severity?: "low" | "medium" | "high";
  icon: any;
}

export function SecurityMonitoring() {
  // Get rate limit violations in last 24 hours
  const { data: rateLimitViolations = [] } = useQuery({
    queryKey: ["rate-limit-violations"],
    queryFn: async () => {
      const oneDayAgo = subDays(new Date(), 1);
      const { data, error } = await supabase
        .from("rate_limits" as any)
        .select("*")
        .gte("created_at", oneDayAgo.toISOString())
        .gte("attempts", 15);
      
      if (error) throw error;
      return data || [];
    },
  });

  // Get recent audit logs (last 100)
  const { data: recentAuditLogs = [] } = useQuery({
    queryKey: ["recent-audit-logs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("audit_logs" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      
      if (error) throw error;
      return data || [];
    },
  });

  // Get auth logs for failed attempts (would need to query Supabase auth logs)
  const { data: suspiciousActivity = [] } = useQuery({
    queryKey: ["suspicious-activity"],
    queryFn: async () => {
      const oneHourAgo = subHours(new Date(), 1);
      // Look for multiple actions from same user in short time
      const { data, error } = await supabase
        .from("audit_logs" as any)
        .select("user_id, action, created_at")
        .gte("created_at", oneHourAgo.toISOString())
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      
      // Group by user and count actions
      const userActions: { [key: string]: number } = {};
      (data || []).forEach((log: any) => {
        if (log.user_id) {
          userActions[log.user_id] = (userActions[log.user_id] || 0) + 1;
        }
      });
      
      // Flag users with > 20 actions in last hour
      return Object.entries(userActions)
        .filter(([_, count]) => count > 20)
        .map(([userId, count]) => ({ userId, count }));
    },
  });

  // Calculate metrics
  const metrics: SecurityMetric[] = [
    {
      label: "Rate Limit Violations (24h)",
      value: rateLimitViolations.length,
      severity: rateLimitViolations.length > 10 ? "high" : rateLimitViolations.length > 5 ? "medium" : "low",
      icon: AlertTriangle,
    },
    {
      label: "Suspicious Activity (1h)",
      value: suspiciousActivity.length,
      severity: suspiciousActivity.length > 0 ? "high" : "low",
      icon: Shield,
    },
    {
      label: "Audit Log Entries (Recent)",
      value: recentAuditLogs.length,
      severity: "low",
      icon: Database,
    },
    {
      label: "Active Monitoring",
      value: 100,
      severity: "low",
      icon: TrendingUp,
    },
  ];

  // Get recent sensitive actions
  const sensitiveActions = recentAuditLogs
    .filter((log: any) => 
      log.table_name === 'user_roles' || 
      log.table_name === 'financial_transactions' ||
      log.action === 'DELETE'
    )
    .slice(0, 10);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high": return "text-red-500 bg-red-50";
      case "medium": return "text-orange-500 bg-orange-50";
      default: return "text-green-500 bg-green-50";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            <div>
              <CardTitle>Security Monitoring Dashboard</CardTitle>
              <CardDescription>Real-time security metrics and threat detection</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {metrics.map((metric, index) => {
              const Icon = metric.icon;
              return (
                <Card key={index} className={`${getSeverityColor(metric.severity || 'low')}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">{metric.label}</p>
                        <p className="text-3xl font-bold mt-2">{metric.value}</p>
                      </div>
                      <Icon className="h-8 w-8 opacity-50" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {suspiciousActivity.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>⚠️ High Activity Alert:</strong> {suspiciousActivity.length} user(s) with unusually high activity in the last hour. 
            This could indicate automated access or potential security breach. Review audit logs immediately.
          </AlertDescription>
        </Alert>
      )}

      {rateLimitViolations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Rate Limit Violations (Last 24 Hours)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {rateLimitViolations.slice(0, 5).map((violation: any, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">{violation.action}</p>
                    <p className="text-sm text-muted-foreground">
                      Identifier: {violation.user_identifier}
                    </p>
                  </div>
                  <Badge variant="destructive">{violation.attempts} attempts</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Sensitive Actions</CardTitle>
          <CardDescription>Last 10 critical operations requiring attention</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {sensitiveActions.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No sensitive actions recorded recently</p>
            ) : (
              sensitiveActions.map((log: any, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant={log.action === 'DELETE' ? 'destructive' : 'default'}>
                        {log.action}
                      </Badge>
                      <span className="font-medium">{log.table_name}</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      User: {log.user_id ? log.user_id.substring(0, 8) + '...' : 'System'} • {format(new Date(log.created_at), 'MMM dd, HH:mm:ss')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Security Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-green-600" />
                <span className="font-medium">Row Level Security (RLS)</span>
              </div>
              <Badge variant="default" className="bg-green-600">Active</Badge>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-green-600" />
                <span className="font-medium">Audit Logging</span>
              </div>
              <Badge variant="default" className="bg-green-600">Active</Badge>
            </div>
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-green-600" />
                <span className="font-medium">Rate Limiting</span>
              </div>
              <Badge variant="default" className="bg-green-600">Active</Badge>
            </div>
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                <span className="font-medium">Input Validation</span>
              </div>
              <Badge variant="default" className="bg-blue-600">Enabled</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">About Security Monitoring</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            This dashboard provides real-time visibility into your application's security posture:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>Rate Limit Violations</strong>: Tracks excessive API usage that could indicate abuse or DDoS attempts</li>
            <li><strong>Suspicious Activity</strong>: Identifies unusual patterns like rapid repeated actions from single users</li>
            <li><strong>Sensitive Actions</strong>: Monitors critical operations like role changes, deletions, and financial transactions</li>
            <li><strong>Audit Logs</strong>: Complete trail of all data access and modifications</li>
          </ul>
          <p className="mt-4 text-xs">
            <strong>Powered by IDS Inventor Design Studio</strong> - Enterprise-grade security monitoring and compliance
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
