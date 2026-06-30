import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Clock, LogIn, LogOut, User, MapPin } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function TimeClock() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (user) {
      loadProfile();
      checkActiveSession();
    }
  }, [user]);

  const loadProfile = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (!error && data) {
      setProfile(data);
    }
  };

  const checkActiveSession = async () => {
    if (!user) return;

    setLoadingSession(true);
    const { data, error } = await supabase
      .from("employee_attendance")
      .select("*")
      .eq("employee_id", user.id)
      .is("clock_out", null)
      .order("clock_in", { ascending: false })
      .limit(1)
      .single();

    if (!error && data) {
      setCurrentSession(data);
    }
    setLoadingSession(false);
  };

  const handleClockIn = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("employee_attendance")
        .insert({
          employee_id: user.id,
          clock_in: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      setCurrentSession(data);
      toast({
        title: "Clocked In",
        description: `Welcome! You clocked in at ${format(new Date(), "HH:mm:ss")}`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleClockOut = async () => {
    if (!currentSession) return;

    try {
      const { error } = await supabase
        .from("employee_attendance")
        .update({
          clock_out: new Date().toISOString(),
        })
        .eq("id", currentSession.id);

      if (error) throw error;

      const clockInTime = new Date(currentSession.clock_in);
      const clockOutTime = new Date();
      const hours = ((clockOutTime.getTime() - clockInTime.getTime()) / (1000 * 60 * 60)).toFixed(2);

      toast({
        title: "Clocked Out",
        description: `You worked ${hours} hours today. Great job!`,
      });

      setCurrentSession(null);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getSessionDuration = () => {
    if (!currentSession) return "00:00:00";
    
    const start = new Date(currentSession.clock_in);
    const diff = currentTime.getTime() - start.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  if (loading || loadingSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background">
        <Clock className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background p-4">
        <Card className="w-full max-w-md p-8 text-center">
          <User className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
          <h2 className="text-2xl font-bold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground mb-6">Please log in to access the time clock.</p>
          <Button onClick={() => window.location.href = "/auth"} size="lg" className="w-full">
            Go to Login
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      {/* Header */}
      <div className="relative border-b bg-gradient-primary overflow-hidden">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="container relative mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-white/20 backdrop-blur-sm shadow-glow">
              <Clock className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Time Clock</h1>
              <p className="text-white/90 mt-1">Track your work hours</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="grid gap-6">
          {/* Current Time Display */}
          <Card className="p-8 bg-gradient-to-br from-card to-card/80 border-2">
            <div className="text-center">
              <div className="text-6xl font-bold font-mono text-primary mb-2">
                {format(currentTime, "HH:mm:ss")}
              </div>
              <div className="text-2xl text-muted-foreground">
                {format(currentTime, "EEEE, MMMM d, yyyy")}
              </div>
            </div>
          </Card>

          {/* Employee Info */}
          {profile && (
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-xl bg-primary/10">
                  <User className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold">{profile.full_name}</h3>
                  <p className="text-muted-foreground">ID: {profile.employee_id}</p>
                </div>
              </div>
            </Card>
          )}

          {/* Session Status */}
          {currentSession ? (
            <Card className="p-8 bg-gradient-to-br from-chart-1 to-chart-1/80 border-2">
              <div className="text-center text-white">
                <LogIn className="h-12 w-12 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-2">Currently Clocked In</h2>
                <div className="text-lg mb-2">
                  Started at: {format(new Date(currentSession.clock_in), "HH:mm:ss")}
                </div>
                <div className="text-4xl font-bold font-mono mb-6">
                  {getSessionDuration()}
                </div>
                <Button
                  onClick={handleClockOut}
                  size="lg"
                  variant="secondary"
                  className="w-full max-w-md text-lg h-16"
                >
                  <LogOut className="mr-2 h-6 w-6" />
                  Clock Out
                </Button>
              </div>
            </Card>
          ) : (
            <Card className="p-8 bg-gradient-to-br from-chart-2 to-chart-2/80 border-2">
              <div className="text-center text-white">
                <Clock className="h-12 w-12 mx-auto mb-4" />
                <h2 className="text-2xl font-bold mb-6">Ready to Start Your Shift?</h2>
                <Button
                  onClick={handleClockIn}
                  size="lg"
                  className="w-full max-w-md text-lg h-16 bg-white text-primary hover:bg-white/90"
                >
                  <LogIn className="mr-2 h-6 w-6" />
                  Clock In
                </Button>
              </div>
            </Card>
          )}

          {/* Location Info */}
          <Card className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>Location tracking enabled for security</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
