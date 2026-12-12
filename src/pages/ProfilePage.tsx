import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, RotateCcw, Save, Shield, User } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { getInitials } from '@/lib/utils';

export function ProfilePage() {
  const { currentUser, items, isDemoMode, updateProfile, resetDemoData } = useApp();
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
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Your Profile</h1>
          <p className="mt-1 text-sm text-slate-500">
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
                    className="h-16 w-16 rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
                    {getInitials(currentUser.full_name)}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-slate-900">{currentUser.full_name}</h2>
                    <Badge variant={currentUser.role === 'admin' ? 'default' : 'secondary'}>
                      <Shield className="h-3 w-3" />
                      {currentUser.role}
                    </Badge>
                  </div>
                  {currentUser.email && (
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-500">
                      <Mail className="h-3.5 w-3.5" />
                      {currentUser.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-4 rounded-xl bg-slate-50 px-5 py-3 border border-slate-100">
                <div className="text-center">
                  <p className="text-xl font-extrabold text-indigo-600">{myReports.length}</p>
                  <p className="text-[11px] font-medium text-slate-500">Reports Created</p>
                </div>
                <div className="w-px bg-slate-200" />
                <div className="text-center">
                  <p className="text-xl font-extrabold text-emerald-600">{myRecovered}</p>
                  <p className="text-[11px] font-medium text-slate-500">Items Recovered</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Edit Profile */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <User className="h-4 w-4 text-indigo-600" />
              Edit Profile Details
            </CardTitle>
            <CardDescription>
              Your full name is masked publicly (e.g., &ldquo;Elena V.&rdquo;) until an ownership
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
                        description: 'Restored initial hackathon sample dataset.',
                        variant: 'info',
                      });
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo Dataset
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                    Synced with Supabase Profile
                  </span>
                )}

                <Button type="submit" disabled={saving}>
                  <Save className="h-4 w-4" />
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
