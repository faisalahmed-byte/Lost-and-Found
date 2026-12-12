import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CaretDown, Key, Shield, SpinnerGap, UserCheck } from '@phosphor-icons/react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { cn } from '@/lib/utils';

export function LoginPage() {
  const {
    backendMode,
    backendReady,
    isDemoMode,
    profiles,
    signIn,
    signInWithGoogle,
    sendPasswordReset,
    switchDemoUser,
  } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoExpanded, setDemoExpanded] = useState(false);

  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast({ title: 'Missing fields', description: 'Enter both email and password.', variant: 'error' });
      return;
    }
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) {
      toast({ title: 'Login Failed', description: error, variant: 'error' });
      return;
    }
    toast({ title: 'Welcome back!', description: 'Signed in successfully.', variant: 'success' });
    navigate('/dashboard');
  };

  const handleGoogle = async () => {
    const { error } = await signInWithGoogle();
    if (error) {
      toast({ title: 'Google Sign-In Unavailable', description: error, variant: 'error' });
      return;
    }
    if (isDemoMode) {
      toast({ title: 'Signed in (Demo Mode)', variant: 'success' });
      navigate('/dashboard');
    }
  };

  const handleQuickDemo = async (profileId: string, label: string, presetEmail?: string, presetPass?: string) => {
    if (!backendReady) {
      toast({
        title: 'Connecting to database',
        description: 'Please try again in a moment.',
        variant: 'info',
      });
      return;
    }
    if (isDemoMode) {
      switchDemoUser(profileId);
      toast({ title: `Signed in as ${label}`, description: 'Demo session active.', variant: 'success' });
      navigate('/dashboard');
      return;
    }
    if (presetEmail && presetPass) {
      setLoading(true);
      const { error } = await signIn(presetEmail, presetPass);
      setLoading(false);
      if (error) {
        toast({ title: 'Quick Login Failed', description: error, variant: 'error' });
        return;
      }
      toast({ title: `Signed in as ${label}`, description: 'Connected to database.', variant: 'success' });
      navigate('/dashboard');
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetSending(true);
    const res = await sendPasswordReset(resetEmail);
    setResetSending(false);
    if (res.error) {
      toast({ title: 'Reset Failed', description: res.error, variant: 'error' });
      return;
    }
    toast({ title: 'Reset Sent', description: res.message, variant: 'success' });
    setForgotOpen(false);
  };

  const demoUser = profiles.find((p) => p.role === 'user');
  const demoAdmin = profiles.find((p) => p.role === 'admin');

  return (
    <div className="min-h-screen bg-[#F6F4EF] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo to="/" />
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to track your reports, matches, and handoffs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email Address</Label>
                <Input
                  id="login-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="login-password">Password</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email);
                      setForgotOpen(true);
                    }}
                    className="text-xs font-semibold text-[#0D5C57] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <SpinnerGap className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" weight="bold" />
                )}
                Sign In
              </Button>
            </form>

            {backendMode !== 'neon' && (
              <>
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-[#DFDBD2]" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-white px-2 text-[#78756E] font-medium">Or continue with</span>
                  </div>
                </div>

                <Button type="button" variant="outline" className="w-full" onClick={handleGoogle}>
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                  Continue with Google
                </Button>
              </>
            )}

            {(isDemoMode || backendMode === 'neon') &&
              import.meta.env.VITE_DISABLE_QUICK_DEMO !== 'true' && (
                <div className="rounded-lg border border-[#DFDBD2] bg-[#FAF9F6]">
                  <button
                    type="button"
                    aria-expanded={demoExpanded}
                    onClick={() => setDemoExpanded((prev) => !prev)}
                    className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#181816] transition-colors cursor-pointer"
                  >
                    <span>Quick Demo Access</span>
                    <CaretDown
                      className={cn(
                        'h-3.5 w-3.5 transition-transform duration-150',
                        demoExpanded && 'rotate-180'
                      )}
                      weight="bold"
                    />
                  </button>

                  {demoExpanded && (
                    <div className="border-t border-[#EFECE4] p-3 space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={loading || !backendReady}
                          onClick={() =>
                            handleQuickDemo(
                              demoUser?.id ?? 'demo-user-1',
                              'Abdul Wasay',
                              'abdulwasay@university.edu',
                              'demo1234'
                            )
                          }
                        >
                          <UserCheck className="h-3.5 w-3.5" weight="bold" />
                          Demo User
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={loading || !backendReady}
                          onClick={() =>
                            handleQuickDemo(
                              demoAdmin?.id ?? 'demo-admin-1',
                              'Prathyusha (Admin)',
                              'prathyusha@university.edu',
                              'admin1234'
                            )
                          }
                        >
                          <Shield className="h-3.5 w-3.5 text-[#0D5C57]" weight="bold" />
                          Demo Admin
                        </Button>
                      </div>
                      {backendMode === 'neon' && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="w-full h-7 text-[11px] text-[#52504B]"
                          disabled={loading || !backendReady}
                          onClick={() =>
                            handleQuickDemo(
                              'demo-user-2',
                              'Faisal Ahemed',
                              'faisalahemed@university.edu',
                              'demo1234'
                            )
                          }
                        >
                          Switch to 2nd User (Faisal Ahemed)
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              )}

            <p className="text-center text-sm text-[#57534E]">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="font-semibold text-[#0D5C57] hover:underline">
                Sign up
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>

      <Modal
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        title="Reset your password"
        description="Enter your account email and we will send recovery instructions."
      >
        <form onSubmit={handlePasswordReset} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="reset-email">Email Address</Label>
            <Input
              id="reset-email"
              type="email"
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setForgotOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={resetSending}>
              <Key className="h-4 w-4" weight="bold" />
              {resetSending ? 'Sending...' : 'Send Reset Link'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
