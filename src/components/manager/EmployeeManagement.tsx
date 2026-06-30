import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Clock, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow, differenceInMinutes, format } from "date-fns";
import { useAuth } from "@/hooks/useAuth";

export function EmployeeManagement() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: employees } = useQuery({
    queryKey: ["employees-shifts"],
    queryFn: async () => {
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select(`
          *,
          employee_shifts (*)
        `)
        .order("full_name");

      if (error) throw error;
      return profiles;
    },
    refetchInterval: 30000,
  });

  const { data: activeShifts } = useQuery({
    queryKey: ["active-shifts"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employee_shifts")
        .select("*, profiles (full_name, employee_id)")
        .is("clock_out", null)
        .order("clock_in", { ascending: false });

      if (error) throw error;
      return data;
    },
    refetchInterval: 30000,
  });

  const clockInMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("employee_shifts")
        .insert({
          employee_id: user!.id,
        });

      if (error) throw error;

      await supabase
        .from("profiles")
        .update({ clock_in_time: new Date().toISOString() })
        .eq("id", user!.id);
    },
    onSuccess: () => {
      toast.success("Clocked in successfully");
      queryClient.invalidateQueries({ queryKey: ["employees-shifts"] });
      queryClient.invalidateQueries({ queryKey: ["active-shifts"] });
    },
    onError: () => toast.error("Failed to clock in"),
  });

  const clockOutMutation = useMutation({
    mutationFn: async () => {
      const { data: shift } = await supabase
        .from("employee_shifts")
        .select("*")
        .eq("employee_id", user!.id)
        .is("clock_out", null)
        .single();

      if (!shift) throw new Error("No active shift found");

      const { error } = await supabase
        .from("employee_shifts")
        .update({ clock_out: new Date().toISOString() })
        .eq("id", shift.id);

      if (error) throw error;

      await supabase
        .from("profiles")
        .update({ clock_in_time: null })
        .eq("id", user!.id);
    },
    onSuccess: () => {
      toast.success("Clocked out successfully");
      queryClient.invalidateQueries({ queryKey: ["employees-shifts"] });
      queryClient.invalidateQueries({ queryKey: ["active-shifts"] });
    },
    onError: () => toast.error("Failed to clock out"),
  });

  const currentEmployee = employees?.find((e) => e.id === user?.id);
  const isClockedIn = currentEmployee?.clock_in_time !== null;

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-primary/10 to-accent/10">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Your Shift Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Current Status</p>
              <Badge variant={isClockedIn ? "default" : "secondary"} className="mt-1">
                {isClockedIn ? "Clocked In" : "Clocked Out"}
              </Badge>
            </div>
            {isClockedIn ? (
              <Button onClick={() => clockOutMutation.mutate()} variant="destructive">
                <UserX className="w-4 h-4 mr-2" />
                Clock Out
              </Button>
            ) : (
              <Button onClick={() => clockInMutation.mutate()}>
                <UserCheck className="w-4 h-4 mr-2" />
                Clock In
              </Button>
            )}
          </div>
          {isClockedIn && currentEmployee?.clock_in_time && (
            <p className="text-sm">
              Clocked in {formatDistanceToNow(new Date(currentEmployee.clock_in_time), { addSuffix: true })}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Currently Active Shifts</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Employee</TableHead>
                <TableHead>Employee ID</TableHead>
                <TableHead>Clock In Time</TableHead>
                <TableHead>Duration</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeShifts?.map((shift) => (
                <TableRow key={shift.id}>
                  <TableCell className="font-medium">{shift.profiles?.full_name}</TableCell>
                  <TableCell>{shift.profiles?.employee_id}</TableCell>
                  <TableCell>{format(new Date(shift.clock_in), "PPp")}</TableCell>
                  <TableCell>
                    {Math.floor(differenceInMinutes(new Date(), new Date(shift.clock_in)) / 60)}h{" "}
                    {differenceInMinutes(new Date(), new Date(shift.clock_in)) % 60}m
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>All Employees</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Employee ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Total Shifts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees?.map((employee) => (
                <TableRow key={employee.id}>
                  <TableCell className="font-medium">{employee.full_name}</TableCell>
                  <TableCell>{employee.employee_id}</TableCell>
                  <TableCell>
                    <Badge variant={employee.clock_in_time ? "default" : "secondary"}>
                      {employee.clock_in_time ? "Active" : "Off Duty"}
                    </Badge>
                  </TableCell>
                  <TableCell>{employee.employee_shifts?.length || 0}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
