import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calendar as CalendarIcon, Clock, Plus, Users } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";

export function ShiftScheduling() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [viewDate, setViewDate] = useState<Date>(new Date());

  const [shiftForm, setShiftForm] = useState({
    employeeId: "",
    shiftDate: format(new Date(), "yyyy-MM-dd"),
    startTime: "09:00",
    endTime: "17:00",
    role: "cashier",
    notes: "",
  });

  const { data: employees = [] } = useQuery({
    queryKey: ["employees"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("active", true)
        .order("full_name");
      if (error) throw error;
      return data;
    },
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ["shifts", viewDate],
    queryFn: async () => {
      const startOfWeek = new Date(viewDate);
      startOfWeek.setDate(viewDate.getDate() - viewDate.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 7);

      const { data, error } = await supabase
        .from("shift_schedules")
        .select("*, profiles(*)")
        .gte("shift_date", format(startOfWeek, "yyyy-MM-dd"))
        .lte("shift_date", format(endOfWeek, "yyyy-MM-dd"))
        .order("shift_date")
        .order("start_time");

      if (error) throw error;
      return data;
    },
  });

  const createShift = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("shift_schedules").insert({
        employee_id: shiftForm.employeeId,
        shift_date: shiftForm.shiftDate,
        start_time: shiftForm.startTime,
        end_time: shiftForm.endTime,
        role: shiftForm.role,
        notes: shiftForm.notes,
        status: "scheduled",
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Shift scheduled successfully" });
      queryClient.invalidateQueries({ queryKey: ["shifts"] });
      setIsOpen(false);
      setShiftForm({
        employeeId: "",
        shiftDate: format(new Date(), "yyyy-MM-dd"),
        startTime: "09:00",
        endTime: "17:00",
        role: "cashier",
        notes: "",
      });
    },
  });

  const updateShiftStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase
        .from("shift_schedules")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Shift status updated" });
      queryClient.invalidateQueries({ queryKey: ["shifts"] });
    },
  });

  const deleteShift = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("shift_schedules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: "Shift deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["shifts"] });
    },
  });

  const getShiftsForDate = (date: Date) => {
    return shifts.filter(
      (shift: any) => shift.shift_date === format(date, "yyyy-MM-dd")
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "default";
      case "cancelled":
        return "destructive";
      case "in_progress":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Shift Scheduling</h2>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" />
              Schedule Shift
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule New Shift</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Employee</Label>
                <Select
                  value={shiftForm.employeeId}
                  onValueChange={(val) => setShiftForm({ ...shiftForm, employeeId: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.full_name} ({emp.employee_id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Date</Label>
                <Input
                  type="date"
                  value={shiftForm.shiftDate}
                  onChange={(e) => setShiftForm({ ...shiftForm, shiftDate: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Start Time</Label>
                  <Input
                    type="time"
                    value={shiftForm.startTime}
                    onChange={(e) => setShiftForm({ ...shiftForm, startTime: e.target.value })}
                  />
                </div>
                <div>
                  <Label>End Time</Label>
                  <Input
                    type="time"
                    value={shiftForm.endTime}
                    onChange={(e) => setShiftForm({ ...shiftForm, endTime: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label>Role</Label>
                <Select
                  value={shiftForm.role}
                  onValueChange={(val) => setShiftForm({ ...shiftForm, role: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="cashier">Cashier</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="kitchen">Kitchen Staff</SelectItem>
                    <SelectItem value="server">Server</SelectItem>
                    <SelectItem value="cleaner">Cleaner</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Notes</Label>
                <Textarea
                  value={shiftForm.notes}
                  onChange={(e) => setShiftForm({ ...shiftForm, notes: e.target.value })}
                  placeholder="Any special instructions..."
                />
              </div>

              <Button onClick={() => createShift.mutate()} className="w-full">
                Schedule Shift
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="h-5 w-5" />
              Calendar View
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={viewDate}
              onSelect={(date) => date && setViewDate(date)}
              className="rounded-md border"
            />
            <div className="mt-4">
              <h3 className="font-semibold mb-2">
                Shifts for {format(viewDate, "MMMM d, yyyy")}
              </h3>
              {getShiftsForDate(viewDate).length === 0 ? (
                <p className="text-sm text-muted-foreground">No shifts scheduled</p>
              ) : (
                <div className="space-y-2">
                  {getShiftsForDate(viewDate).map((shift: any) => (
                    <Card key={shift.id} className="p-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{shift.profiles?.full_name}</p>
                          <p className="text-sm text-muted-foreground">
                            <Clock className="inline h-3 w-3 mr-1" />
                            {shift.start_time} - {shift.end_time}
                          </p>
                          <Badge variant="outline" className="mt-1">
                            {shift.role}
                          </Badge>
                        </div>
                        <Badge variant={getStatusColor(shift.status)}>{shift.status}</Badge>
                      </div>
                      {shift.notes && (
                        <p className="text-xs text-muted-foreground mt-2">{shift.notes}</p>
                      )}
                      <div className="flex gap-2 mt-2">
                        {shift.status === "scheduled" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateShiftStatus.mutate({ id: shift.id, status: "in_progress" })
                              }
                            >
                              Start
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                updateShiftStatus.mutate({ id: shift.id, status: "cancelled" })
                              }
                            >
                              Cancel
                            </Button>
                          </>
                        )}
                        {shift.status === "in_progress" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              updateShiftStatus.mutate({ id: shift.id, status: "completed" })
                            }
                          >
                            Complete
                          </Button>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              All Scheduled Shifts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shifts.map((shift: any) => (
                  <TableRow key={shift.id}>
                    <TableCell className="font-medium">
                      {shift.profiles?.full_name}
                    </TableCell>
                    <TableCell>{format(new Date(shift.shift_date), "MMM d")}</TableCell>
                    <TableCell className="text-sm">
                      {shift.start_time} - {shift.end_time}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{shift.role}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={getStatusColor(shift.status)}>{shift.status}</Badge>
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteShift.mutate(shift.id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
