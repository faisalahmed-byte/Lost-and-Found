import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ShieldWarning } from '@phosphor-icons/react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useApp } from '@/context/AppContext';

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireAdmin?: boolean;
}) {
  const { currentUser, isLoading } = useApp();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F4EF]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D5EBE9] border-t-[#0D5C57]" />
          <p className="text-sm font-medium text-[#57534E]">Loading Lost &amp; Found...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && currentUser.role !== 'admin') {
    return (
      <AppLayout>
        <div className="mx-auto max-w-lg py-16">
          <Card>
            <CardContent className="pt-8 pb-8 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#FEF1EC] text-[#B93815]">
                <ShieldWarning className="h-7 w-7" weight="duotone" />
              </div>
              <h1 className="font-display text-xl font-bold text-[#181816]">Admin Access Required</h1>
              <p className="text-sm text-[#57534E]">
                This moderation console is restricted to authorized administrators. In Demo Mode, you
                can switch to the Admin account using the Demo Account Switcher in the sidebar.
              </p>
              <Button asChild>
                <Link to="/dashboard">Return to Dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return <>{children}</>;
}
