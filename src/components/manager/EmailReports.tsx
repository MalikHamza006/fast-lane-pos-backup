import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Mail, Plus, Trash2 } from "lucide-react";

export function EmailReports() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isAddingReport, setIsAddingReport] = useState(false);
  const [email, setEmail] = useState("");
  const [reportType, setReportType] = useState("sales_summary");
  const [frequency, setFrequency] = useState("daily");

  const { data: emailSettings = [] } = useQuery({
    queryKey: ["email-report-settings", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("email_report_settings")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const addReportMutation = useMutation({
    mutationFn: async () => {
      if (!email || !reportType || !frequency) {
        throw new Error("All fields are required");
      }

      const { error } = await supabase.from("email_report_settings").insert({
        user_id: user!.id,
        email,
        report_type: reportType,
        frequency,
        enabled: true,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Email report scheduled");
      queryClient.invalidateQueries({ queryKey: ["email-report-settings"] });
      setIsAddingReport(false);
      setEmail("");
      setReportType("sales_summary");
      setFrequency("daily");
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to add email report");
    },
  });

  const toggleReportMutation = useMutation({
    mutationFn: async ({ id, enabled }: { id: string; enabled: boolean }) => {
      const { error } = await supabase
        .from("email_report_settings")
        .update({ enabled })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["email-report-settings"] });
    },
  });

  const deleteReportMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("email_report_settings")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Email report removed");
      queryClient.invalidateQueries({ queryKey: ["email-report-settings"] });
    },
    onError: () => {
      toast.error("Failed to remove email report");
    },
  });

  const reportTypeLabels: Record<string, string> = {
    sales_summary: "Sales Summary",
    inventory_status: "Inventory Status",
    employee_performance: "Employee Performance",
    customer_feedback: "Customer Feedback",
    financial_overview: "Financial Overview",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Mail className="h-6 w-6" />
            Email Reports
          </h2>
          <p className="text-muted-foreground">Schedule automated reports to your inbox</p>
        </div>
        <Dialog open={isAddingReport} onOpenChange={setIsAddingReport}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Email Report
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Email Report</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Email Address</Label>
                <Input
                  type="email"
                  placeholder="your@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Report Type</Label>
                <Select value={reportType} onValueChange={setReportType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(reportTypeLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Frequency</Label>
                <Select value={frequency} onValueChange={setFrequency}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={() => addReportMutation.mutate()}
                disabled={!email || addReportMutation.isPending}
                className="w-full"
              >
                Schedule Report
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Scheduled Reports</CardTitle>
          <CardDescription>Manage your automated email reports</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Report Type</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Frequency</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last Sent</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {emailSettings.map((setting: any) => (
                <TableRow key={setting.id}>
                  <TableCell className="font-medium">
                    {reportTypeLabels[setting.report_type] || setting.report_type}
                  </TableCell>
                  <TableCell>{setting.email}</TableCell>
                  <TableCell className="capitalize">{setting.frequency}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={setting.enabled}
                        onCheckedChange={(checked) =>
                          toggleReportMutation.mutate({ id: setting.id, enabled: checked })
                        }
                      />
                      <Badge variant={setting.enabled ? "default" : "secondary"}>
                        {setting.enabled ? "Active" : "Paused"}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    {setting.last_sent_at ? (
                      new Date(setting.last_sent_at).toLocaleDateString()
                    ) : (
                      <span className="text-muted-foreground">Never</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteReportMutation.mutate(setting.id)}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {emailSettings.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No email reports scheduled yet
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-gradient-to-r from-primary/5 to-accent/5">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Mail className="h-8 w-8 text-primary mt-1" />
            <div>
              <h3 className="font-semibold mb-2">About Email Reports</h3>
              <p className="text-sm text-muted-foreground">
                Email reports are automatically generated and sent to your inbox based on the schedule you set. 
                Reports include comprehensive data, charts, and insights to help you make informed decisions. 
                You can pause or delete reports at any time.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
