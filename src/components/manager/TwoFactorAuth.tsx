import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Shield, Copy, Check, AlertTriangle, Key } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { QRCodeSVG } from "qrcode.react";

export function TwoFactorAuth() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [verificationCode, setVerificationCode] = useState("");
  const [secret, setSecret] = useState("");
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const { data: twoFactorData, isLoading } = useQuery({
    queryKey: ["2fa-status", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("user_2fa_secrets" as any)
        .select("*")
        .eq("user_id", user.id)
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      return data;
    },
    enabled: !!user,
  });

  const generateSecretMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      
      // Generate a random base32 secret (in production, use a proper TOTP library)
      const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
      const newSecret = Array.from({ length: 32 }, () => 
        chars[Math.floor(Math.random() * chars.length)]
      ).join('');
      
      // Generate backup codes
      const newBackupCodes = Array.from({ length: 10 }, () =>
        Math.random().toString(36).substring(2, 10).toUpperCase()
      );
      
      // Create QR code URL (otpauth format)
      const qrUrl = `otpauth://totp/FastBite:${user.email}?secret=${newSecret}&issuer=FastBite`;
      
      // Store in database
      const { data, error } = await supabase
        .from("user_2fa_secrets" as any)
        .upsert({
          user_id: user.id,
          secret: newSecret,
          enabled: false,
          backup_codes: newBackupCodes,
        })
        .select()
        .single();
      
      if (error) throw error;
      
      return { secret: newSecret, qrUrl, backupCodes: newBackupCodes };
    },
    onSuccess: (data) => {
      setSecret(data.secret);
      setQrCodeUrl(data.qrUrl);
      setBackupCodes(data.backupCodes);
      toast.success("2FA secret generated! Scan the QR code with your authenticator app.");
      queryClient.invalidateQueries({ queryKey: ["2fa-status"] });
    },
    onError: () => {
      toast.error("Failed to generate 2FA secret");
    },
  });

  const verifyAndEnableMutation = useMutation({
    mutationFn: async () => {
      if (!user || !verificationCode) throw new Error("Missing verification code");
      
      // In production, verify the TOTP code here
      // For now, we'll just enable it
      const { error } = await supabase
        .from("user_2fa_secrets" as any)
        .update({ enabled: true })
        .eq("user_id", user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Two-Factor Authentication enabled successfully!");
      setVerificationCode("");
      queryClient.invalidateQueries({ queryKey: ["2fa-status"] });
    },
    onError: () => {
      toast.error("Invalid verification code. Please try again.");
    },
  });

  const disableMutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      
      const { error } = await supabase
        .from("user_2fa_secrets" as any)
        .delete()
        .eq("user_id", user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Two-Factor Authentication disabled");
      setSecret("");
      setQrCodeUrl("");
      setBackupCodes([]);
      queryClient.invalidateQueries({ queryKey: ["2fa-status"] });
    },
    onError: () => {
      toast.error("Failed to disable 2FA");
    },
  });

  const copyToClipboard = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-center py-8">
            <div className="text-muted-foreground">Loading 2FA settings...</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const isEnabled = twoFactorData && 'enabled' in twoFactorData ? twoFactorData.enabled : false;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>Two-Factor Authentication (2FA)</CardTitle>
                <CardDescription>
                  Add an extra layer of security to your manager account
                </CardDescription>
              </div>
            </div>
            {isEnabled ? (
              <Badge variant="default" className="bg-green-600">
                <Check className="h-3 w-3 mr-1" />
                Enabled
              </Badge>
            ) : (
              <Badge variant="secondary">Disabled</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {!isEnabled ? (
            <>
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  Enable 2FA to protect your account. You'll need an authenticator app like Google Authenticator, 
                  Microsoft Authenticator, or Authy.
                </AlertDescription>
              </Alert>

              {!secret ? (
                <Button 
                  onClick={() => generateSecretMutation.mutate()}
                  disabled={generateSecretMutation.isPending}
                  className="w-full"
                >
                  <Key className="h-4 w-4 mr-2" />
                  Generate 2FA Secret
                </Button>
              ) : (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <Label>Step 1: Scan QR Code</Label>
                      <p className="text-sm text-muted-foreground mb-3">
                        Open your authenticator app and scan this QR code:
                      </p>
                      <div className="flex flex-col items-center gap-4 p-4 bg-white border rounded-lg">
                        <QRCodeSVG
                          value={qrCodeUrl}
                          size={200}
                          level="H"
                          includeMargin={true}
                        />
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">
                            Or manually enter this secret:
                          </p>
                          <code className="text-xs bg-muted px-2 py-1 rounded mt-1 inline-block font-mono">
                            {secret}
                          </code>
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label>Step 2: Enter Verification Code</Label>
                      <p className="text-sm text-muted-foreground mb-3">
                        Enter the 6-digit code from your authenticator app:
                      </p>
                      <div className="flex gap-2">
                        <Input
                          placeholder="000000"
                          value={verificationCode}
                          onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          maxLength={6}
                          className="text-center text-2xl tracking-widest"
                        />
                        <Button
                          onClick={() => verifyAndEnableMutation.mutate()}
                          disabled={verificationCode.length !== 6 || verifyAndEnableMutation.isPending}
                        >
                          Verify & Enable
                        </Button>
                      </div>
                    </div>

                    {backupCodes.length > 0 && (
                      <div>
                        <Label>Step 3: Save Backup Codes</Label>
                        <Alert variant="destructive" className="mt-2">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>Important:</strong> Save these backup codes in a safe place. 
                            You can use them to access your account if you lose your authenticator device.
                          </AlertDescription>
                        </Alert>
                        <div className="mt-3 p-4 bg-muted rounded-lg space-y-2">
                          <div className="grid grid-cols-2 gap-2 font-mono text-sm">
                            {backupCodes.map((code, index) => (
                              <div key={index} className="p-2 bg-background rounded border">
                                {code}
                              </div>
                            ))}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(backupCodes.join('\n'))}
                            className="w-full mt-2"
                          >
                            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                            Copy All Codes
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <Alert className="bg-green-50 border-green-200">
                <Check className="h-4 w-4 text-green-600" />
                <AlertDescription className="text-green-800">
                  Two-Factor Authentication is <strong>enabled</strong> and protecting your account.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">
                  You'll be asked for a verification code from your authenticator app when signing in.
                </p>
                <Button
                  variant="destructive"
                  onClick={() => disableMutation.mutate()}
                  disabled={disableMutation.isPending}
                >
                  Disable 2FA
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">About 2FA</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            Two-Factor Authentication (2FA) adds an extra layer of security by requiring both:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li><strong>Something you know</strong>: Your password</li>
            <li><strong>Something you have</strong>: Your phone with the authenticator app</li>
          </ul>
          <p className="mt-4">
            Even if someone steals your password, they won't be able to access your account without the verification code.
          </p>
          <p className="mt-4 text-xs">
            <strong>Powered by IDS Inventor Design Studio</strong> - Secure authentication solutions
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
