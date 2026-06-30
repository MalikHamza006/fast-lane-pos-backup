import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Calendar, Clock, User, Edit, Download } from "lucide-react";
import { format } from "date-fns";
import { useState } from "react";

export function AttendanceManagement() {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));

  const { data: attendanceRecords, isLoading } = useQuery({
    queryKey: ["attendance-management", selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employee_attendance")
        .select(`
          *,
          profiles!employee_attendance_employee_id_fkey(full_name, employee_id)
        `)
        .gte("clock_in", `${selectedDate}T00:00:00`)
        .lt("clock_in", `${selectedDate}T23:59:59`)
        .order("clock_in", { ascending: false });

      if (error) throw error;
      return data;
    },
  });

  const { data: summaryStats } = useQuery({
    queryKey: ["attendance-stats", selectedDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("employee_attendance")
        .select("total_hours, clock_out")
        .gte("clock_in", `${selectedDate}T00:00:00`)
        .lt("clock_in", `${selectedDate}T23:59:59`);

      if (error) throw error;

      const totalHours = data?.reduce((sum, record) => sum + (Number(record.total_hours) || 0), 0);
      const clockedIn = data?.filter((r) => !r.clock_out).length;
      const completed = data?.filter((r) => r.clock_out).length;

      return {
        totalEmployees: data?.length || 0,
        clockedIn: clockedIn || 0,
        completed: completed || 0,
        totalHours: totalHours?.toFixed(2) || 0,
      };
    },
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Attendance Management</CardTitle>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-auto"
                />
              </div>
              <Button variant="outline" size="sm">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4 mb-6">
            <Card className="bg-gradient-to-br from-chart-1 to-chart-1/80">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{summaryStats?.totalEmployees}</div>
                  <div className="text-sm text-white/80">Total Employees</div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-chart-2 to-chart-2/80">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{summaryStats?.clockedIn}</div>
                  <div className="text-sm text-white/80">Currently Clocked In</div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-chart-3 to-chart-3/80">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{summaryStats?.completed}</div>
                  <div className="text-sm text-white/80">Completed Shifts</div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-chart-4 to-chart-4/80">
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">{summaryStats?.totalHours}h</div>
                  <div className="text-sm text-white/80">Total Hours</div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-2">
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading attendance records...</div>
            ) : attendanceRecords && attendanceRecords.length > 0 ? (
              attendanceRecords.map((record: any) => (
                <div key={record.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent">
                  <div className="flex items-center gap-4">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold">{record.profiles?.full_name}</div>
                      <div className="text-sm text-muted-foreground">
                        ID: {record.profiles?.employee_id}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">In:</span>
                        <span>{format(new Date(record.clock_in), "HH:mm:ss")}</span>
                      </div>
                      {record.clock_out && (
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">Out:</span>
                          <span>{format(new Date(record.clock_out), "HH:mm:ss")}</span>
                        </div>
                      )}
                    </div>

                    <div className="text-center min-w-[80px]">
                      {record.total_hours ? (
                        <>
                          <div className="font-bold text-lg">{Number(record.total_hours).toFixed(2)}h</div>
                          <Badge variant="default">Completed</Badge>
                        </>
                      ) : (
                        <Badge variant="secondary">Active</Badge>
                      )}
                    </div>

                    <Button variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No attendance records for this date.</p>
                <p className="text-sm mt-2">Select a different date or wait for employees to clock in.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
