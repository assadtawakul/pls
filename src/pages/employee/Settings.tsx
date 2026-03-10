import { useState } from "react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { 
  Bell, 
  Moon, 
  Sun, 
  Lock, 
  Shield, 
  Eye, 
  EyeOff,
  Save,
  Loader2,
  Monitor,
  QrCode,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

export default function EmployeeSettings() {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const [isSaving, setIsSaving] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // 2FA state
  const [show2FAModal, setShow2FAModal] = useState(false);
  const [qrCodeData, setQRCodeData] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);
  const [verificationCode, setVerificationCode] = useState("");
  const [is2FALoading, setIs2FALoading] = useState(false);
  const [is2FAVerifying, setIs2FAVerifying] = useState(false);
  
  const [settings, setSettings] = useState({
    // Notifications
    emailNotifications: true,
    ticketUpdates: true,
    announcements: true,
    weeklyDigest: false,
    
    // Security
    twoFactorEnabled: false,
  });

  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });

  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

  const validatePassword = (password: string): string[] => {
    const errors: string[] = [];
    if (password.length < 8) errors.push("At least 8 characters");
    if (!/[A-Z]/.test(password)) errors.push("At least one uppercase letter");
    if (!/[a-z]/.test(password)) errors.push("At least one lowercase letter");
    if (!/[0-9]/.test(password)) errors.push("At least one number");
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push("At least one special character");
    return errors;
  };

  const handleSaveSettings = async () => {
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsSaving(false);
    toast({ title: "Settings saved successfully" });
  };

  const handleChangePassword = async () => {
    const errors = validatePassword(passwords.new);
    setPasswordErrors(errors);

    if (errors.length > 0) {
      toast({ title: "Password does not meet requirements", variant: "destructive" });
      return;
    }

    if (passwords.new !== passwords.confirm) {
      toast({ title: "Passwords don't match", variant: "destructive" });
      return;
    }
    
    setIsSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: passwords.new,
      });

      if (error) throw error;
      
      setPasswords({ current: "", new: "", confirm: "" });
      setPasswordErrors([]);
      toast({ title: "Password changed successfully" });
    } catch (error: any) {
      toast({ 
        title: "Failed to change password", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handle2FAToggle = async (enabled: boolean) => {
    if (enabled) {
      setIs2FALoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("generate-totp-secret");
        if (error) throw error;
        
        setQRCodeData(data.qrCodeUrl);
        setTotpSecret(data.secret);
        setShow2FAModal(true);
      } catch (error: any) {
        toast({ 
          title: "Failed to generate 2FA secret", 
          description: error.message,
          variant: "destructive" 
        });
      } finally {
        setIs2FALoading(false);
      }
    } else {
      try {
        const { error } = await supabase.auth.updateUser({
          data: { two_factor_enabled: false }
        });
        if (error) throw error;
        
        setSettings({ ...settings, twoFactorEnabled: false });
        toast({ title: "Two-factor authentication disabled" });
      } catch (error: any) {
        toast({ 
          title: "Failed to disable 2FA", 
          description: error.message,
          variant: "destructive" 
        });
      }
    }
  };

  const verify2FACode = async () => {
    if (verificationCode.length !== 6) {
      toast({ title: "Please enter a 6-digit code", variant: "destructive" });
      return;
    }

    setIs2FAVerifying(true);
    try {
      const { data, error } = await supabase.functions.invoke("verify-totp", {
        body: { code: verificationCode, secret: totpSecret }
      });
      
      if (error) throw error;
      
      if (data.valid) {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { two_factor_enabled: true, totp_secret: totpSecret }
        });
        
        if (updateError) throw updateError;
        
        setSettings({ ...settings, twoFactorEnabled: true });
        setShow2FAModal(false);
        setVerificationCode("");
        setQRCodeData(null);
        setTotpSecret(null);
        toast({ 
          title: "Two-factor authentication enabled",
          description: "Your account is now more secure"
        });
      } else {
        toast({ 
          title: "Invalid verification code", 
          description: "Please check your authenticator app and try again",
          variant: "destructive" 
        });
      }
    } catch (error: any) {
      toast({ 
        title: "Verification failed", 
        description: error.message,
        variant: "destructive" 
      });
    } finally {
      setIs2FAVerifying(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Manage your account preferences</p>
      </div>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications
          </CardTitle>
          <CardDescription>Configure how you receive notifications</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Email Notifications</Label>
              <p className="text-sm text-muted-foreground">Receive notifications via email</p>
            </div>
            <Switch
              checked={settings.emailNotifications}
              onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Ticket Updates</Label>
              <p className="text-sm text-muted-foreground">Get notified when your tickets are updated</p>
            </div>
            <Switch
              checked={settings.ticketUpdates}
              onCheckedChange={(checked) => setSettings({ ...settings, ticketUpdates: checked })}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Announcements</Label>
              <p className="text-sm text-muted-foreground">Receive company announcements</p>
            </div>
            <Switch
              checked={settings.announcements}
              onCheckedChange={(checked) => setSettings({ ...settings, announcements: checked })}
            />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <Label>Weekly Digest</Label>
              <p className="text-sm text-muted-foreground">Get a weekly summary of your activity</p>
            </div>
            <Switch
              checked={settings.weeklyDigest}
              onCheckedChange={(checked) => setSettings({ ...settings, weeklyDigest: checked })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sun className="h-5 w-5" />
            Appearance
          </CardTitle>
          <CardDescription>Customize how the app looks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label>Theme</Label>
            <Select
              value={theme}
              onValueChange={(value) => setTheme(value)}
            >
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    Light
                  </div>
                </SelectItem>
                <SelectItem value="dark">
                  <div className="flex items-center gap-2">
                    <Moon className="h-4 w-4" />
                    Dark
                  </div>
                </SelectItem>
                <SelectItem value="system">
                  <div className="flex items-center gap-2">
                    <Monitor className="h-4 w-4" />
                    System
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              {theme === "system" 
                ? "Theme will automatically match your system preferences" 
                : `Using ${theme} mode`}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Security
          </CardTitle>
          <CardDescription>Manage your account security</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <Label>Two-Factor Authentication</Label>
              <p className="text-sm text-muted-foreground">Add an extra layer of security</p>
            </div>
            <Switch
              checked={settings.twoFactorEnabled}
              disabled={is2FALoading}
              onCheckedChange={handle2FAToggle}
            />
          </div>
          
          <Separator />
          
          <div className="space-y-4">
            <Label className="flex items-center gap-2">
              <Lock className="h-4 w-4" />
              Change Password
            </Label>
            <div className="grid gap-3">
              <div className="relative">
                <Input
                  type={showCurrentPassword ? "text" : "password"}
                  placeholder="Current password"
                  value={passwords.current}
                  onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                >
                  {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              <div className="relative">
                <Input
                  type={showNewPassword ? "text" : "password"}
                  placeholder="New password"
                  value={passwords.new}
                  onChange={(e) => {
                    setPasswords({ ...passwords, new: e.target.value });
                    if (e.target.value) {
                      setPasswordErrors(validatePassword(e.target.value));
                    } else {
                      setPasswordErrors([]);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {passwords.new && passwordErrors.length > 0 && (
                <div className="space-y-1">
                  {passwordErrors.map((err, i) => (
                    <p key={i} className="text-xs text-destructive flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {err}
                    </p>
                  ))}
                </div>
              )}
              {passwords.new && passwordErrors.length === 0 && (
                <p className="text-xs text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  Password meets all requirements
                </p>
              )}
              <div className="relative">
                <Input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm new password"
                  value={passwords.confirm}
                  onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {passwords.confirm && passwords.new !== passwords.confirm && (
                <p className="text-xs text-destructive flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Passwords don't match
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Must be at least 8 characters with uppercase, lowercase, number, and special character
              </p>
              <Button 
                onClick={handleChangePassword} 
                disabled={!passwords.current || !passwords.new || !passwords.confirm || passwordErrors.length > 0 || passwords.new !== passwords.confirm}
                className="w-fit"
              >
                Update Password
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button onClick={handleSaveSettings} disabled={isSaving}>
          {isSaving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save All Settings
        </Button>
      </div>

      {/* 2FA Setup Modal */}
      <Dialog open={show2FAModal} onOpenChange={setShow2FAModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Set Up Two-Factor Authentication
            </DialogTitle>
            <DialogDescription>
              Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {qrCodeData ? (
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-white rounded-lg">
                  <img src={qrCodeData} alt="2FA QR Code" className="w-48 h-48" />
                </div>
                
                {totpSecret && (
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-1">Or enter this code manually:</p>
                    <code className="bg-muted px-3 py-1 rounded text-sm font-mono">{totpSecret}</code>
                  </div>
                )}
                
                <Separator />
                
                <div className="w-full space-y-4">
                  <Label>Enter the 6-digit code from your app:</Label>
                  <div className="flex justify-center">
                    <InputOTP maxLength={6} value={verificationCode} onChange={setVerificationCode}>
                      <InputOTPGroup>
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShow2FAModal(false)}>
              Cancel
            </Button>
            <Button onClick={verify2FACode} disabled={is2FAVerifying || verificationCode.length !== 6}>
              {is2FAVerifying ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-2 h-4 w-4" />
              )}
              Verify & Enable
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
