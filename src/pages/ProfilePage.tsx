import React, { useEffect, useState } from 'react';
import { ArrowCounterClockwise, CheckCircle, EnvelopeSimple, FloppyDisk, Shield, User } from '@phosphor-icons/react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { getInitials } from '@/lib/utils';

export function ProfilePage() {
  const { currentUser, items, isDemoMode, backendMode, updateProfile, resetDemoData } = useApp();
  const { toast } = useToast();

  const [fullName, setFullName] = useState(currentUser?.full_name ?? '');
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatar_url ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setFullName(currentUser?.full_name ?? '');
    setAvatarUrl(currentUser?.avatar_url ?? '');
  }, [currentUser?.id, currentUser?.full_name, currentUser?.avatar_url]);

  if (!currentUser) return null;

  const myReports = items.filter((i) => i.user_id === currentUser.id);
  const myRecovered = myReports.filter((i) => i.status === 'recovered').length;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const { error } = await updateProfile({
      full_name: fullName,
      avatar_url: avatarUrl.trim() || null,
    });
    setSaving(false);
    if (error) {
      toast({ title: 'Update Failed', description: error, variant: 'error' });
      return;
    }
    toast({ title: 'Profile Updated', description: 'Your changes have been saved.', variant: 'success' });
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#181816]">
            Your Profile
          </h1>
          <p className="mt-1 text-sm text-[#57534E]">
            Manage your account information and view your community impact.
          </p>
        </div>

        {/* Summary Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                {currentUser.avatar_url ? (
                  <img
                    src={currentUser.avatar_url}
                    alt={currentUser.full_name}
                    className="h-16 w-16 rounded-xl object-cover border border-[#DFDBD2]"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-[#0D5C57] text-xl font-bold text-white">
                    {getInitials(currentUser.full_name)}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[#181816]">
                      {currentUser.full_name}
                    </h2>
                    <Badge variant={currentUser.role === 'admin' ? 'default' : 'secondary'}>
                      <Shield className="h-3 w-3" weight="bold" />
                      {currentUser.role}
                    </Badge>
                  </div>
                  {currentUser.email && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-[#57534E]">
                      <EnvelopeSimple className="h-3.5 w-3.5" weight="bold" />
                      {currentUser.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-4 rounded-xl bg-[#F6F4EF] px-5 py-3 border border-[#E6E2D8]">
                <div className="text-center">
                  <p className="font-mono text-xl font-bold text-[#0D5C57] tabular-nums">
                    {myReports.length}
                  </p>
                  <p className="text-[11px] font-medium text-[#57534E]">Reports Created</p>
                </div>
                <div className="w-px bg-[#DFDBD2]" />
                <div className="text-center">
                  <p className="font-mono text-xl font-bold text-[#15803D] tabular-nums">
                    {myRecovered}
                  </p>
                  <p className="text-[11px] font-medium text-[#57534E]">Items Recovered</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Edit Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-[#0D5C57]" weight="bold" />
              Edit Profile Details
            </CardTitle>
            <CardDescription>
              Your full name is masked publicly (e.g., &ldquo;Abdul W.&rdquo;) until an ownership
              verification is approved.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="prof-name">Full Name</Label>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prof-avatar">Avatar Image URL (optional)</Label>
                <Input
                  id="prof-avatar"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="https://..."
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                {isDemoMode ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      resetDemoData();
                      toast({
                        title: 'Demo Data Reset',
                        description: 'Restored initial sample dataset.',
                        variant: 'info',
                      });
                    }}
                  >
                    <ArrowCounterClockwise className="h-3.5 w-3.5" weight="bold" />
                    Reset Demo Dataset
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#15803D]">
                    <CheckCircle className="h-4 w-4" weight="fill" />
                    Synced with {backendMode === 'neon' ? 'Neon Database' : 'Supabase Profile'}
                  </span>
                )}

                <Button type="submit" disabled={saving}>
                  <FloppyDisk className="h-4 w-4" weight="bold" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
