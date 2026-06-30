import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { 
  UtensilsCrossed, 
  Shield, 
  Mail, 
  RefreshCw, 
  AlertCircle,
  ArrowLeft
} from "lucide-react";

const Auth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [showResendConfirmation, setShowResendConfirmation] = useState(false);
  const [showEmailNotConfirmed, setShowEmailNotConfirmed] = useState(false);
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loginError, setLoginError] = useState("");
  const [redirectAttempted, setRedirectAttempted] = useState(false);
  
  // 2FA states
  const [show2FA, setShow2FA] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [pendingUser, setPendingUser] = useState<any>(null);

  // Mock admin credentials
  const MOCK_ADMIN_EMAIL = "hamzamalik789890@gmail.com";
  const MOCK_ADMIN_PASSWORD = "Admin@123";

  // Mock admin user data
  const MOCK_ADMIN_USER = {
    id: "ee74f08f-7cc5-4816-aa75-149530338cf9",
    email: "hamzamalik789890@gmail.com",
    full_name: "Malik",
    role: "admin",
    employee_id: "EM002"
  };

  useEffect(() => {
    // ONLY run this check if we're on the /auth page
    if (location.pathname !== '/auth') {
      return;
    }

    const checkUser = async () => {
      // Prevent multiple redirect attempts
      if (redirectAttempted) {
        console.log("Redirect already attempted, skipping...");
        return;
      }

      setIsLoading(true);
      
      // Check for mock admin session first
      const mockAdmin = localStorage.getItem('mock_admin');
      if (mockAdmin) {
        try {
          const adminData = JSON.parse(mockAdmin);
          if (adminData.role === 'admin') {
            console.log("Mock admin session found, redirecting to admin panel");
            setRedirectAttempted(true);
            // Clear the mock session to prevent loop
            localStorage.removeItem('mock_admin');
            navigate("/admin", { replace: true });
            return;
          }
        } catch (e) {
          console.error("Error parsing mock admin data:", e);
          localStorage.removeItem('mock_admin');
        }
      }

      const { data: { session } } = await supabase.auth.getSession();
      
      if (session) {
        // Check user role
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", session.user.id)
          .single();
        
        console.log("User role from auth check:", profile?.role);
        
        // Redirect based on role - CHECK ADMIN FIRST
        if (profile?.role === 'admin' || profile?.role === 'super_admin') {
          console.log("✅ Redirecting to admin panel...");
          setRedirectAttempted(true);
          navigate("/admin", { replace: true });
          return;
        } else if (profile?.role === 'manager') {
          console.log("Redirecting to manager dashboard...");
          setRedirectAttempted(true);
          navigate("/manager", { replace: true });
          return;
        } else {
          console.log("Redirecting to home...");
          setRedirectAttempted(true);
          navigate("/", { replace: true });
          return;
        }
      }
      
      setIsLoading(false);
    };
    
    // Add a small delay to prevent rapid re-renders
    const timeoutId = setTimeout(() => {
      checkUser();
    }, 100);

    return () => clearTimeout(timeoutId);
  }, [navigate, location.pathname, redirectAttempted]);

  // Check if trying to access admin
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('admin') === 'true') {
      setIsAdminLogin(true);
      // Pre-fill mock admin credentials
      setEmail(MOCK_ADMIN_EMAIL);
      setPassword(MOCK_ADMIN_PASSWORD);
    }
  }, [location.search]);

  // Handle Forgot Password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) throw error;
      
      setResetSent(true);
      toast.success("Password reset email sent! Check your inbox.");
    } catch (error: any) {
      console.error("Reset password error:", error);
      toast.error(error.message || "Failed to send reset email");
    } finally {
      setLoading(false);
    }
  };

  // Resend confirmation email
  const handleResendConfirmation = async (emailToResend?: string) => {
    const targetEmail = emailToResend || email;
    if (!targetEmail) {
      toast.error("Please enter your email address");
      return;
    }

    setResendLoading(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
        }
      });

      if (error) throw error;
      
      setShowResendConfirmation(true);
      setShowEmailNotConfirmed(false);
      toast.success(`Confirmation email resent to ${targetEmail}! Please check your inbox.`);
    } catch (error: any) {
      console.error("Resend error:", error);
      toast.error(error.message || "Failed to resend confirmation email");
    } finally {
      setResendLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setShowEmailNotConfirmed(false);
    setLoginError("");

    try {
      if (isLogin) {
        // Check for mock admin login first
        if (isAdminLogin && email === MOCK_ADMIN_EMAIL && password === MOCK_ADMIN_PASSWORD) {
          console.log("Mock admin login detected!");
          
          // Try to sign in with Supabase (this might fail if user doesn't exist in auth)
          const { data: authData, error } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password: password,
          });

          if (error) {
            console.log("Supabase login failed, using mock admin access...");
            console.log("Error details:", error.message);
            
            // Store mock admin session in localStorage
            localStorage.setItem('mock_admin', JSON.stringify(MOCK_ADMIN_USER));
            
            toast.success("Mock Admin Login Successful! (Development Mode)");
            // Add a small delay before redirecting
            setTimeout(() => {
              navigate("/admin", { replace: true });
            }, 500);
            setLoading(false);
            return;
          }

          if (authData.user) {
            console.log("Supabase login successful for admin user!");
            
            // Check if user has admin role
            const { data: profile } = await supabase
              .from("profiles")
              .select("role")
              .eq("id", authData.user.id)
              .single();

            if (profile?.role === 'admin' || profile?.role === 'super_admin') {
              toast.success("Welcome to Admin Panel!");
              setTimeout(() => {
                navigate("/admin", { replace: true });
              }, 500);
            } else {
              // User exists but not admin, update role to admin
              const { error: updateError } = await supabase
                .from("profiles")
                .update({ role: 'admin' })
                .eq("id", authData.user.id);

              if (updateError) {
                console.error("Error updating role:", updateError);
                toast.error("Failed to assign admin role");
              } else {
                toast.success("Admin role assigned! Welcome to Admin Panel.");
                setTimeout(() => {
                  navigate("/admin", { replace: true });
                }, 500);
              }
            }
            setLoading(false);
            return;
          }
        }

        // Regular login flow
        console.log("Attempting regular login with email:", email);
        
        const { data: authData, error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: password,
        });

        if (error) {
          console.error("Login error:", error);
          
          // Check if error is due to 2FA requirement
          if (error.message.toLowerCase().includes('2fa') || 
              error.message.toLowerCase().includes('two-factor') ||
              error.message.toLowerCase().includes('totp')) {
            setPendingUser({ email, password });
            setShow2FA(true);
            toast.info("Two-factor authentication required");
            setLoading(false);
            return;
          }

          // Check if error is due to email not confirmed
          if (error.message.includes("Email not confirmed")) {
            setShowEmailNotConfirmed(true);
            toast.error(
              <div className="flex flex-col gap-2">
                <span>Please confirm your email address before logging in.</span>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => handleResendConfirmation(email)}
                  disabled={resendLoading}
                  className="mt-1"
                >
                  {resendLoading ? (
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4 mr-2" />
                  )}
                  Resend Confirmation Email
                </Button>
              </div>,
              { duration: 10000 }
            );
            setLoading(false);
            return;
          }

          // Check if error is invalid credentials and we're in admin mode
          if (isAdminLogin && error.message.includes("Invalid login credentials")) {
            // Try mock admin login as fallback
            if (email === MOCK_ADMIN_EMAIL && password === MOCK_ADMIN_PASSWORD) {
              console.log("Mock admin login fallback triggered");
              localStorage.setItem('mock_admin', JSON.stringify(MOCK_ADMIN_USER));
              toast.success("Mock Admin Login Successful! (Development Mode)");
              setTimeout(() => {
                navigate("/admin", { replace: true });
              }, 500);
              setLoading(false);
              return;
            }
          }

          throw error;
        }

        console.log("Login successful for user:", authData.user?.email);

        // Successful login - check role and redirect
        await handleSuccessfulLogin(authData.user);
        
        // Get user role with better error handling
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", authData.user.id)
          .maybeSingle();

        if (profileError) {
          console.error("Profile fetch error:", profileError);
          toast.error("Error fetching user profile");
          setLoading(false);
          return;
        }

        const userRole = profile?.role || 'employee';
        console.log("User role after login:", userRole);
          
        // Redirect based on role - CHECK ADMIN FIRST
        if (userRole === 'admin' || userRole === 'super_admin') {
          toast.success("Welcome to Admin Panel!");
          console.log("✅ Redirecting admin user to /admin");
          setTimeout(() => {
            navigate("/admin", { replace: true });
          }, 500);
        } else if (userRole === 'manager') {
          toast.success("Welcome back, Manager!");
          console.log("Redirecting manager user to /manager");
          setTimeout(() => {
            navigate("/manager", { replace: true });
          }, 500);
        } else {
          toast.success("Welcome back!");
          console.log("Redirecting regular user to /");
          setTimeout(() => {
            navigate("/", { replace: true });
          }, 500);
        }
      } else {
        // SIGNUP
        if (!fullName || !employeeId) {
          toast.error("Please fill in all fields");
          setLoading(false);
          return;
        }

        // Check if employee_id already exists
        const { data: existingEmployee } = await supabase
          .from("profiles")
          .select("employee_id")
          .eq("employee_id", employeeId)
          .maybeSingle();

        if (existingEmployee) {
          toast.error("Employee ID already exists. Please use a different one.");
          setLoading(false);
          return;
        }

        // Create the user
        const { data: authData, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              employee_id: employeeId,
            },
            emailRedirectTo: `${window.location.origin}/auth`,
          },
        });

        if (signUpError) {
          if (signUpError.message.includes('rate limit')) {
            toast.error("Too many signup attempts. Please wait a few minutes before trying again.");
          } else if (signUpError.message.includes('already registered')) {
            toast.error("This email is already registered. Please sign in instead.");
            setIsLogin(true);
          } else {
            throw signUpError;
          }
          setLoading(false);
          return;
        }

        if (authData.user) {
          // Check if profile already exists
          const { data: existingProfile } = await supabase
            .from("profiles")
            .select("id")
            .eq("id", authData.user.id)
            .maybeSingle();

          if (!existingProfile) {
            // Create profile only if it doesn't exist
            const { error: profileError } = await supabase
              .from("profiles")
              .insert({
                id: authData.user.id,
                full_name: fullName,
                employee_id: employeeId,
                active: true,
                role: 'employee'
              });

            if (profileError) {
              console.error("Profile creation error:", profileError);
              toast.error("Account created but profile setup failed. Please contact support.");
            } else {
              toast.success("Account created successfully! Please check your email to confirm.");
              setShowResendConfirmation(true);
            }
          } else {
            toast.success("Account already exists! Please sign in.");
            setIsLogin(true);
          }
          
          // Clear form
          setFullName("");
          setEmployeeId("");
          setPassword("");
        }
      }
    } catch (error: any) {
      console.error("Auth error:", error);
      
      // User-friendly error messages
      let errorMessage = error.message || "An error occurred";
      
      if (errorMessage.includes("Invalid login credentials")) {
        errorMessage = "Invalid email or password. Please try again.";
        setLoginError("Invalid email or password. Please check your credentials and try again.");
        toast.error(errorMessage);
      } else if (errorMessage.includes("Email not confirmed")) {
        errorMessage = "Please confirm your email address before logging in.";
        setShowEmailNotConfirmed(true);
        toast.error(
          <div className="flex flex-col gap-2">
            <span>Please confirm your email address before logging in.</span>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => handleResendConfirmation(email)}
              disabled={resendLoading}
              className="mt-1"
            >
              {resendLoading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Mail className="w-4 h-4 mr-2" />
              )}
              Resend Confirmation Email
            </Button>
          </div>,
          { duration: 10000 }
        );
        setLoading(false);
        return;
      } else if (errorMessage.includes("already registered")) {
        errorMessage = "This email is already registered. Please sign in.";
        setIsLogin(true);
        toast.error(errorMessage);
      } else if (errorMessage.includes("rate limit")) {
        errorMessage = "Too many attempts. Please wait a few minutes before trying again.";
        toast.error(errorMessage);
      } else {
        toast.error(errorMessage);
      }
    } finally {
      if (!show2FA) {
        setLoading(false);
      }
    }
  };

  // Handle 2FA verification
  const handle2FAVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (!pendingUser) {
        throw new Error("No pending user found");
      }

      // Attempt to sign in again with the stored credentials
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: pendingUser.email,
        password: pendingUser.password,
      });

      if (error) throw error;

      // Verify the TOTP code
      const { error: verifyError } = await supabase.auth.verifyOtp({
        userId: authData.user?.id,
        token: verificationCode,
        type: 'totp'
      });

      if (verifyError) {
        console.error("2FA verification error:", verifyError);
        toast.error("Invalid verification code. Please try again.");
        setLoading(false);
        return;
      }

      // 2FA verified - complete login
      await handleSuccessfulLogin(authData.user);
      toast.success("Welcome back!");
      setShow2FA(false);
      setVerificationCode("");
      
      // Redirect based on role - CHECK ADMIN FIRST
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authData.user.id)
        .single();
        
      const userRole = profile?.role || 'employee';
      
      if (userRole === 'admin' || userRole === 'super_admin') {
        console.log("✅ 2FA: Redirecting admin user to /admin");
        setTimeout(() => {
          navigate("/admin", { replace: true });
        }, 500);
      } else if (userRole === 'manager') {
        console.log("2FA: Redirecting manager user to /manager");
        setTimeout(() => {
          navigate("/manager", { replace: true });
        }, 500);
      } else {
        console.log("2FA: Redirecting regular user to /");
        setTimeout(() => {
          navigate("/", { replace: true });
        }, 500);
      }
    } catch (error: any) {
      console.error("2FA error:", error);
      toast.error(error.message || "Failed to verify 2FA");
    } finally {
      setLoading(false);
    }
  };

  // Helper function to handle successful login
  const handleSuccessfulLogin = async (user: any) => {
    const userId = user?.id;
    if (userId) {
      // Check if profile exists
      const { data: existingProfile } = await supabase
        .from("profiles")
        .select("id, role, full_name, employee_id")
        .eq("id", userId)
        .maybeSingle();

      if (!existingProfile) {
        const meta = user?.user_metadata || {};
        const fallbackEmp = `EMP${userId.slice(0, 8)}`;
        const { error: insertError } = await supabase.from("profiles").insert({
          id: userId,
          full_name: meta.full_name || "New Employee",
          employee_id: meta.employee_id || fallbackEmp,
          active: true,
          role: 'employee'
        });
        
        if (insertError) {
          console.error("Error creating profile:", insertError);
        }
      }
    }
  };

  // Handle going back from 2FA
  const handleBackToLogin = () => {
    setShow2FA(false);
    setPendingUser(null);
    setVerificationCode("");
    setLoading(false);
  };

  // Handle admin login toggle
  const toggleAdminLogin = () => {
    setIsAdminLogin(!isAdminLogin);
    if (!isAdminLogin) {
      // Switching to admin mode - pre-fill mock credentials
      setEmail(MOCK_ADMIN_EMAIL);
      setPassword(MOCK_ADMIN_PASSWORD);
    } else {
      // Switching to regular mode - clear fields
      setEmail("");
      setPassword("");
    }
    setShowForgotPassword(false);
    setLoginError("");
  };

  // Show loading state during initial check
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Render Forgot Password screen
  if (showForgotPassword) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
        <Card className="w-full max-w-md shadow-2xl border-2">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto bg-primary rounded-full p-4 w-fit">
              <Shield className="w-10 h-10 text-primary-foreground" />
            </div>
            <CardTitle className="text-3xl font-bold">Reset Password</CardTitle>
            <CardDescription className="text-base">
              {resetSent 
                ? "Check your email for the reset link" 
                : "Enter your email to receive a password reset link"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {resetSent ? (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <p className="text-green-800">
                    Password reset link sent to <strong>{resetEmail}</strong>
                  </p>
                  <p className="text-sm text-green-600 mt-2">
                    Please check your spam folder if you don't see it.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    setShowForgotPassword(false);
                    setResetSent(false);
                    setResetEmail("");
                  }}
                  className="w-full"
                >
                  Back to Login
                </Button>
              </div>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="resetEmail">Email Address</Label>
                  <Input
                    id="resetEmail"
                    type="email"
                    placeholder="you@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    className="h-12 text-base"
                  />
                </div>
                <Button
                  type="submit"
                  className="w-full h-14 text-lg font-semibold"
                  disabled={loading}
                >
                  {loading ? "Sending..." : "Send Reset Link"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowForgotPassword(false)}
                  className="w-full"
                >
                  Back to Login
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render 2FA verification screen
  if (show2FA) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
        <Card className="w-full max-w-md shadow-2xl border-2">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto bg-primary rounded-full p-4 w-fit">
              <Shield className="w-10 h-10 text-primary-foreground" />
            </div>
            <CardTitle className="text-3xl font-bold">Two-Factor Authentication</CardTitle>
            <CardDescription className="text-base">
              Enter the verification code from your authenticator app
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handle2FAVerification} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="verificationCode">Verification Code</Label>
                <Input
                  id="verificationCode"
                  type="text"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  maxLength={6}
                  className="h-14 text-2xl text-center tracking-widest"
                  autoFocus
                />
                <p className="text-sm text-muted-foreground text-center">
                  Enter the 6-digit code from Google Authenticator or your preferred app
                </p>
              </div>
              <Button
                type="submit"
                className="w-full h-14 text-lg font-semibold"
                disabled={loading || verificationCode.length !== 6}
              >
                {loading ? "Verifying..." : "Verify & Sign In"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={handleBackToLogin}
                className="w-full"
              >
                Back to Login
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render main auth screen
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 p-4">
      <Card className="w-full max-w-md shadow-2xl border-2">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto bg-primary rounded-full p-4 w-fit">
            {isAdminLogin ? (
              <Shield className="w-10 h-10 text-primary-foreground" />
            ) : (
              <UtensilsCrossed className="w-10 h-10 text-primary-foreground" />
            )}
          </div>
          <CardTitle className="text-3xl font-bold">
            {isAdminLogin ? "Admin Panel" : "FastBite POS"}
          </CardTitle>
          <CardDescription className="text-base">
            {isAdminLogin 
              ? "Secure administrator access" 
              : isLogin 
                ? "Sign in to your account" 
                : "Create a new employee account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && !isAdminLogin && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    type="text"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required={!isLogin}
                    className="h-12 text-base"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employeeId">Employee ID</Label>
                  <Input
                    id="employeeId"
                    type="text"
                    placeholder="EMP001"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    required={!isLogin}
                    className="h-12 text-base"
                  />
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder={isAdminLogin ? "admin@example.com" : "you@example.com"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-12 text-base"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-12 text-base"
              />
              {isLogin && !isAdminLogin && (
                <Button
                  type="button"
                  variant="link"
                  className="px-0 text-sm text-muted-foreground hover:text-primary"
                  onClick={() => setShowForgotPassword(true)}
                >
                  Forgot password?
                </Button>
              )}
              {isAdminLogin && (
                <p className="text-xs text-green-600 mt-1">
                  🔑 Mock Password: <strong>{MOCK_ADMIN_PASSWORD}</strong>
                </p>
              )}
            </div>

            {/* Login Error Message */}
            {loginError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-red-600">{loginError}</p>
                </div>
              </div>
            )}

            {/* Show email not confirmed warning with resend button */}
            {isLogin && showEmailNotConfirmed && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-yellow-800">
                      Email not confirmed
                    </p>
                    <p className="text-sm text-yellow-700 mt-1">
                      Please check your inbox and click the confirmation link.
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleResendConfirmation(email)}
                      disabled={resendLoading}
                      className="mt-2"
                    >
                      {resendLoading ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Mail className="w-4 h-4 mr-2" />
                      )}
                      Resend Confirmation Email
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* Show resend confirmation button if user just signed up */}
            {!isLogin && showResendConfirmation && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800 mb-2">
                  Please check your email to confirm your account.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleResendConfirmation(email)}
                  disabled={resendLoading}
                  className="w-full"
                >
                  {resendLoading ? (
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Mail className="w-4 h-4 mr-2" />
                  )}
                  Resend Confirmation Email
                </Button>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-14 text-lg font-semibold"
              disabled={loading}
            >
              {loading ? "Processing..." : isLogin ? "Sign In" : "Create Account"}
            </Button>
          </form>

          {/* Toggle between Admin and Regular Login */}
          <div className="mt-4 flex flex-col gap-2">
            {isLogin && (
              <Button
                type="button"
                variant="ghost"
                onClick={toggleAdminLogin}
                className="text-sm flex items-center justify-center gap-2"
              >
                {isAdminLogin ? (
                  <>
                    <UtensilsCrossed className="w-4 h-4" />
                    Switch to Employee Login
                  </>
                ) : (
                  <>
                    <Shield className="w-4 h-4" />
                    Switch to Admin Login
                  </>
                )}
              </Button>
            )}

            {/* Regular login/signup toggle (only show when not in admin mode) */}
            {!isAdminLogin && (
              <Button
                variant="ghost"
                onClick={() => {
                  setIsLogin(!isLogin);
                  setEmail("");
                  setPassword("");
                  setFullName("");
                  setEmployeeId("");
                  setShowResendConfirmation(false);
                  setShowEmailNotConfirmed(false);
                  setShowForgotPassword(false);
                  setLoginError("");
                }}
                className="text-sm"
              >
                {isLogin ? "Need an account? Sign up" : "Already have an account? Sign in"}
              </Button>
            )}

            {/* Back to Home */}
            <Link to="/" className="text-center">
              <Button variant="ghost" className="text-sm w-full">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Button>
            </Link>
          </div>

          {/* Admin Info Box */}
          {isAdminLogin && (
            <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-xs text-green-700">
                <strong>🔑 Admin Access:</strong> Using mock credentials for development.
                <br />
                Email: <strong>{MOCK_ADMIN_EMAIL}</strong>
                <br />
                Password: <strong>{MOCK_ADMIN_PASSWORD}</strong>
                <br />
                <span className="text-xs text-gray-500 mt-1 block">
                  ℹ️ This is a development-only mock login. The admin panel will work with mock data.
                </span>
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;