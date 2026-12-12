import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SpinnerGap, UserPlus } from '@phosphor-icons/react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';

export function SignupPage() {
  const { backendMode, isDemoMode, signUp, signInWithGoogle } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast({ title: 'Invalid Name', description: 'Please enter your full name.', variant: 'error' });
      return;
    }
    if (password.length < 6) {
      toast({
        title: 'Weak Password',
        description: 'Password must be at least 6 characters.',
        variant: 'error',
      });
      return;
    }
    setLoading(true);
    const { error } = await signUp(fullName, email, password);
    setLoading(false);
    if (error) {
      toast({ title: 'Sign Up Failed', description: error, variant: 'error' });
      return;
    }
    toast({
      title: 'Account Created!',
      description: 'Welcome to Lost & Found.',
      variant: 'success',
    });
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#F6F4EF] flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo to="/" />
          {isDemoMode && <Badge variant="warning">Demo Mode Active</Badge>}
        </div>

        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">Create your account</CardTitle>
            <CardDescription>
              Join Lost &amp; Found to report lost or found property and receive instant match alerts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full Name</Label>
                <Input
                  id="signup-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jordan Taylor"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email Address</Label>
                <Input
                  id="signup-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="jordan@university.edu"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Password</Label>
                <Input
                  id="signup-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  required
                />
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? (
                  <SpinnerGap className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" weight="bold" />
                )}
                Create Account
              </Button>
            </form>

            {backendMode !== 'neon' && (
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={async () => {
                  const { error } = await signInWithGoogle();
                  if (error) toast({ title: 'Error', description: error, variant: 'error' });
                  else if (isDemoMode) navigate('/dashboard');
                }}
              >
                Sign up with Google
              </Button>
            )}

            <p className="text-center text-sm text-[#57534E]">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-[#0D5C57] hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
