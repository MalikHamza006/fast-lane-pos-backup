import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { periodStart, periodEnd, hourlyRate = 300 } = await req.json();

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get all completed attendance records for the period
    const { data: attendanceRecords, error: attendanceError } = await supabase
      .from("employee_attendance")
      .select("employee_id, total_hours")
      .gte("clock_in", periodStart)
      .lte("clock_in", periodEnd)
      .not("clock_out", "is", null);

    if (attendanceError) {
      throw attendanceError;
    }

    // Group by employee and calculate totals
    const employeeHours = new Map<string, number>();
    
    attendanceRecords?.forEach((record: any) => {
      const current = employeeHours.get(record.employee_id) || 0;
      employeeHours.set(record.employee_id, current + Number(record.total_hours || 0));
    });

    const payrollRecords = [];

    // Generate payroll for each employee
    for (const [employeeId, totalHours] of employeeHours.entries()) {
      // Calculate pay
      const regularHours = Math.min(totalHours, 160); // Max 160 regular hours per month
      const overtimeHours = Math.max(0, totalHours - 160);
      
      const basePay = regularHours * hourlyRate;
      const overtimePay = overtimeHours * hourlyRate * 1.5; // 1.5x for overtime
      
      const grossPay = basePay + overtimePay;
      const taxAmount = grossPay * 0.1; // 10% tax
      const netPay = grossPay - taxAmount;

      // Check if payroll already exists for this period
      const { data: existing } = await supabase
        .from("payrolls")
        .select("id")
        .eq("employee_id", employeeId)
        .eq("period_start", periodStart)
        .eq("period_end", periodEnd)
        .maybeSingle();

      if (!existing) {
        // Create new payroll record
        const { data: payroll, error: payrollError } = await supabase
          .from("payrolls")
          .insert({
            employee_id: employeeId,
            period_start: periodStart,
            period_end: periodEnd,
            total_hours: totalHours,
            hourly_rate: hourlyRate,
            base_pay: basePay,
            overtime_hours: overtimeHours,
            overtime_pay: overtimePay,
            bonuses: 0,
            deductions: 0,
            tax_amount: taxAmount,
            net_pay: netPay,
            status: "draft",
          })
          .select()
          .single();

        if (payrollError) {
          console.error("Error creating payroll:", payrollError);
        } else {
          payrollRecords.push(payroll);
        }
      }
    }

    console.log(`Generated ${payrollRecords.length} payroll records`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        count: payrollRecords.length,
        records: payrollRecords 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Payroll generation error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
