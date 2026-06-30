import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Database, Trash2, Archive, Calendar, Info } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface RetentionPolicy {
  name: string;
  description: string;
  retention_period: string;
  action: string;
  icon: any;
}

export function DataRetention() {
  const [lastCleanup, setLastCleanup] = useState<any>(null);

  const policies: RetentionPolicy[] = [
    {
      name: "Audit Logs",
      description: "System audit trails and security logs",
      retention_period: "90 days",
      action: "Delete",
      icon: Database,
    },
    {
      name: "Rate Limits",
      description: "Rate limiting records and violation logs",
      retention_period: "7 days",
      action: "Delete",
      icon: Trash2,
    },
    {
      name: "Completed Orders",
      description: "Archived orders and related transaction data",
      retention_period: "2 years",
      action: "Archive",
      icon: Archive,
    },
  ];

  const runCleanupMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('run_data_retention_cleanup' as any);
      
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setLastCleanup(data);
      toast.success("Data retention cleanup completed successfully!");
    },
    onError: (error: any) => {
      toast.error(`Cleanup failed: ${error.message}`);
    },
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Archive className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>Data Retention Policies</CardTitle>
                <CardDescription>
                  Automated data lifecycle management and compliance
                </CardDescription>
              </div>
            </div>
            <Button
              onClick={() => runCleanupMutation.mutate()}
              disabled={runCleanupMutation.isPending}
            >
              {runCleanupMutation.isPending ? "Running..." : "Run Cleanup Now"}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              Data retention policies automatically clean up old data to reduce database size, 
              improve performance, and maintain GDPR compliance. Critical data is archived, not deleted.
            </AlertDescription>
          </Alert>

          <div className="space-y-4">
            <h3 className="font-semibold">Active Retention Policies</h3>
            {policies.map((policy, index) => {
              const Icon = policy.icon;
              return (
                <Card key={index}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        <div className="p-2 rounded-lg bg-primary/10">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <h4 className="font-medium">{policy.name}</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            {policy.description}
                          </p>
                          <div className="flex gap-2 mt-3">
                            <Badge variant="outline">
                              <Calendar className="h-3 w-3 mr-1" />
                              {policy.retention_period}
                            </Badge>
                            <Badge variant={policy.action === 'Delete' ? 'destructive' : 'secondary'}>
                              {policy.action}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {lastCleanup && (
            <Card className="bg-green-50 border-green-200">
              <CardHeader>
                <CardTitle className="text-sm text-green-800">Last Cleanup Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Audit logs cleaned:</span>
                    <Badge variant="outline">
                      {lastCleanup.audit_logs_cleaned ? "✓ Completed" : "Skipped"}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Rate limits cleaned:</span>
                    <Badge variant="outline">
                      {lastCleanup.rate_limits_cleaned ? "✓ Completed" : "Skipped"}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Orders archived:</span>
                    <Badge variant="outline">{lastCleanup.orders_archived || 0} records</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Executed at:</span>
                    <span className="font-mono text-xs">
                      {format(new Date(lastCleanup.executed_at), "MMM dd, yyyy HH:mm:ss")}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">GDPR Compliance</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            These automated retention policies help ensure compliance with data protection regulations:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>Data Minimization</strong>: Only keep data for as long as necessary</li>
            <li><strong>Storage Limitation</strong>: Automatic cleanup of old records</li>
            <li><strong>Right to be Forgotten</strong>: Systematic data deletion</li>
            <li><strong>Audit Trails</strong>: Maintain compliance documentation</li>
          </ul>
          <p className="mt-4">
            Archived data is moved to separate storage for long-term retention while keeping 
            the active database performant.
          </p>
          <p className="mt-4 text-xs">
            <strong>Powered by IDS Inventor Design Studio</strong> - Compliance automation and data governance
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
