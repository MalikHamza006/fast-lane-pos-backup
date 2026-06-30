import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export interface AttendanceRecord {
  id: string;
  employee_id: string;
  branch_id: string | null;
  clock_in: string;
  clock_out: string | null;
  total_hours: number | null;
  device_ip: string | null;
  photo_url: string | null;
  notes: string | null;
  created_at: string;
}

export const useAttendance = (userId?: string) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [currentSession, setCurrentSession] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    if (userId) {
      loadAttendanceRecords();
      checkActiveSession();
    }
  }, [userId]);

  const loadAttendanceRecords = async () => {
    if (!userId) return;

    setLoading(true);
    const { data, error } = await supabase
      .from("employee_attendance")
      .select("*")
      .eq("employee_id", userId)
      .order("clock_in", { ascending: false })
      .limit(30);

    if (error) {
      toast({
        title: "Error",
        description: "Failed to load attendance records",
        variant: "destructive",
      });
    } else {
      setRecords(data || []);
    }
    setLoading(false);
  };

  const checkActiveSession = async () => {
    if (!userId) return;

    const { data, error } = await supabase
      .from("employee_attendance")
      .select("*")
      .eq("employee_id", userId)
      .is("clock_out", null)
      .order("clock_in", { ascending: false })
      .limit(1)
      .single();

    if (!error && data) {
      setCurrentSession(data);
    }
  };

  const clockIn = async (branchId?: string) => {
    if (!userId) return null;

    try {
      const { data, error } = await supabase
        .from("employee_attendance")
        .insert({
          employee_id: userId,
          branch_id: branchId || null,
          clock_in: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSession(data);
      await loadAttendanceRecords();
      
      return data;
    } catch (error: any) {
      toast({
        title: "Clock In Failed",
        description: error.message,
        variant: "destructive",
      });
      return null;
    }
  };

  const clockOut = async (sessionId: string, notes?: string) => {
    try {
      const { error } = await supabase
        .from("employee_attendance")
        .update({
          clock_out: new Date().toISOString(),
          notes: notes || null,
        })
        .eq("id", sessionId);

      if (error) throw error;

      setCurrentSession(null);
      await loadAttendanceRecords();
      
      return true;
    } catch (error: any) {
      toast({
        title: "Clock Out Failed",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }
  };

  const updateSession = async (sessionId: string, updates: Partial<AttendanceRecord>) => {
    try {
      const { error } = await supabase
        .from("employee_attendance")
        .update(updates)
        .eq("id", sessionId);

      if (error) throw error;

      await loadAttendanceRecords();
      if (currentSession?.id === sessionId) {
        await checkActiveSession();
      }
      
      return true;
    } catch (error: any) {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
      return false;
    }
  };

  return {
    loading,
    records,
    currentSession,
    clockIn,
    clockOut,
    updateSession,
    refresh: loadAttendanceRecords,
  };
};
