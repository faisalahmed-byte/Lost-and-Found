import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CaretDown,
  Compass,
  Database,
  FilePlus,
  FolderOpen,
  GitMerge,
  House,
  List,
  MagnifyingGlass,
  Package,
  ShieldWarning,
  SignOut,
  User,
  Users,
  X,
} from '@phosphor-icons/react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/context/ToastContext';
import { cn, getInitials } from '@/lib/utils';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string; weight?: 'regular' | 'bold' | 'duotone' }>;
  badge?: number;
  adminOnly?: boolean;
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const {
    backendMode,
    isDemoMode,
    aiAvailable,
    currentUser,
    profiles,
    matches,
    unreadCount,
    signIn,
    signOut,
    switchDemoUser,
  } = useApp();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(isDemoMode);

  const pendingMatchesCount = matches.filter((m) => m.status === 'pending').length;

  const navItems: NavItem[] = [
    { to: '/dashboard', label: 'Dashboard', icon: House },
    { to: '/browse', label: 'Property Registry', icon: Compass },
    { to: '/report-lost', label: 'Report Lost', icon: FilePlus },
    { to: '/report-found', label: 'Report Found', icon: Package },
    {
      to: '/matches',
      label: 'AI Matches',
      icon: GitMerge,
      badge: pendingMatchesCount > 0 ? pendingMatchesCount : undefined,
    },
    {
      to: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    { to: '/my-reports', label: 'My Reports', icon: FolderOpen },
    { to: '/profile', label: 'Profile', icon: User },
    ...(currentUser?.role === 'admin'
      ? [{ to: '/admin', label: 'Admin Panel', icon: ShieldWarning, adminOnly: true }]
      : []),
  ];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/browse?q=${encodeURIComponent(q)}` : '/browse');
  };

  const handleSignOut = async () => {
    await signOut();
    toast({ title: 'Signed out', description: 'You have been signed out safely.', variant: 'info' });
    navigate('/');
  };

  const handleAccountSwitch = async (value: string, closeMobile?: boolean) => {
    if (!value) return;
    if (isDemoMode) {
      switchDemoUser(value);
      toast({
        title: 'Switched Demo Account',
        description: 'Exploring platform from selected user perspective.',
        variant: 'info',
      });
    } else {
      const pass = value === 'prathyusha@university.edu' ? 'admin1234' : 'demo1234';
      const res = await signIn(value, pass);
      if (res.error) {
        toast({ title: 'Switch failed', description: res.error, variant: 'error' });
      } else {
        toast({
          title: 'Switched Account',
          description: `Signed in as ${value}`,
          variant: 'success',
        });
      }
    }
    if (closeMobile) setMobileMenuOpen(false);
  };

  const renderAccountSelect = (closeMobile?: boolean) =>
    isDemoMode ? (
      <select
        aria-label="Switch demo account"
        value={currentUser?.id ?? ''}
        onChange={(e) => handleAccountSwitch(e.target.value, closeMobile)}
        className="w-full rounded-md border border-[#D5D0C5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#0D5C57]"
      >
        {profiles.map((p) => (
          <option key={p.id} value={p.id}>
            {p.full_name} ({p.role})
          </option>
        ))}
      </select>
    ) : (
      <select
        aria-label="Switch demo account"
        value={currentUser?.email ?? ''}
        onChange={(e) => handleAccountSwitch(e.target.value, closeMobile)}
        className="w-full rounded-md border border-[#D5D0C5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#181816] focus:outline-none focus:ring-2 focus:ring-[#0D5C57]"
      >
        <option value="" disabled>
          Select seeded account...
        </option>
        <option value="abdulwasay@university.edu">Abdul Wasay (user)</option>
        <option value="faisalahemed@university.edu">Faisal Ahemed (user)</option>
        <option value="priya.patel@university.edu">Priya Patel (user)</option>
        <option value="prathyusha@university.edu">Prathyusha (admin)</option>
      </select>
    );

  const dbLabel =
    backendMode === 'supabase' || backendMode === 'neon' ? 'Database Synced' : 'Demo Sandbox';

  return (
    <div className="min-h-screen bg-[#F6F4EF] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DFDBD2] bg-white z-30">
        <div className="flex h-16 items-center justify-between px-5 border-b border-[#EFECE4]">
          <BrandLogo to="/dashboard" />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#E7F3F2] text-[#0D5C57] font-semibold'
                      : 'text-[#52504B] hover:bg-[#F6F4EF] hover:text-[#181816]'
                  )
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" weight="bold" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="tabular-nums inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-[#0D5C57] px-1.5 text-[11px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-[#EFECE4] p-4 space-y-3">
          {(isDemoMode || (backendMode === 'neon' && import.meta.env.VITE_DISABLE_QUICK_DEMO !== 'true')) && (
            <div className="rounded-lg bg-[#FAF9F6] border border-[#DFDBD2]">
              <button
                type="button"
                aria-expanded={switcherOpen}
                onClick={() => setSwitcherOpen((prev) => !prev)}
                className="flex w-full items-center justify-between px-3 py-2 text-xs font-medium text-[#57534E] hover:text-[#181816] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" weight="bold" />
                  <span>{isDemoMode ? 'Demo Account Switcher' : 'Demo Switcher'}</span>
                </span>
                <CaretDown
                  className={cn(
                    'h-3.5 w-3.5 transition-transform duration-150',
                    switcherOpen && 'rotate-180'
                  )}
                  weight="bold"
                />
              </button>

              {switcherOpen && (
                <div className="border-t border-[#EFECE4] p-2.5">{renderAccountSelect()}</div>
              )}
            </div>
          )}

          {currentUser ? (
            <div className="flex items-center justify-between gap-2 rounded-lg bg-[#F6F4EF] border border-[#E6E2D8] p-2.5">
              <Link to="/profile" className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0D5C57] text-xs font-bold text-white">
                  {getInitials(currentUser.full_name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#181816]">
                    {currentUser.full_name}
                  </p>
                  <p className="truncate text-[11px] text-[#78756E] capitalize">
                    {currentUser.role}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                aria-label="Sign out"
                className="rounded-md p-1.5 text-[#78756E] hover:bg-white hover:text-[#B93815] transition-colors cursor-pointer"
              >
                <SignOut className="h-4 w-4" weight="bold" />
              </button>
            </div>
          ) : (
            <Button asChild className="w-full" size="sm">
              <Link to="/login">Sign In</Link>
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-[#DFDBD2] bg-white/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-[#52504B] hover:bg-[#EFECE4] lg:hidden cursor-pointer"
              aria-label="Open menu"
            >
              <List className="h-5 w-5" weight="bold" />
            </button>
            <div className="lg:hidden">
              <BrandLogo to="/dashboard" compact />
            </div>

            <form
              onSubmit={handleGlobalSearch}
              className="hidden sm:flex items-center relative w-72 md:w-96"
            >
              <MagnifyingGlass className="pointer-events-none absolute left-3 h-4 w-4 text-[#78756E]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search property registry by item, color, or place..."
                className="h-9 w-full rounded-lg border border-[#D5D0C5] bg-[#FAF9F6] pl-9 pr-3 text-sm text-[#181816] placeholder:text-[#8C887F] focus:bg-white focus:border-[#0D5C57] focus:outline-none focus:ring-2 focus:ring-[#0D5C57]/20"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            {isDemoMode && (
              <Badge
                variant="warning"
                className="hidden sm:inline-flex font-mono text-[11px]"
                title={aiAvailable ? 'Gemini AI + Deterministic Fallback ready' : 'Local Deterministic Matcher active'}
              >
                <Database className="h-3 w-3" weight="bold" />
                {dbLabel}
              </Badge>
            )}

            <Link
              to="/notifications"
              className="relative rounded-lg border border-[#DFDBD2] bg-white p-2 text-[#52504B] hover:bg-[#F6F4EF] hover:text-[#0D5C57] transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" weight="bold" />
              {unreadCount > 0 && (
                <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B93815] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            {currentUser ? (
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg border border-[#DFDBD2] bg-white py-1 pl-1.5 pr-3 hover:bg-[#F6F4EF] transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0D5C57] text-[11px] font-bold text-white">
                  {getInitials(currentUser.full_name)}
                </div>
                <span className="hidden md:inline text-xs font-semibold text-[#181816] max-w-[120px] truncate">
                  {currentUser.full_name}
                </span>
              </Link>
            ) : (
              <Button asChild size="sm">
                <Link to="/login">Login</Link>
              </Button>
            )}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Slide-out Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#181816]/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="h-full w-72 bg-white p-5 border-r border-[#DFDBD2] flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#EFECE4]">
                <BrandLogo to="/dashboard" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="rounded-lg p-1.5 text-[#52504B] hover:bg-[#EFECE4]"
                >
                  <X className="h-5 w-5" weight="bold" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium',
                          isActive
                            ? 'bg-[#E7F3F2] text-[#0D5C57] font-semibold'
                            : 'text-[#52504B] hover:bg-[#F6F4EF]'
                        )
                      }
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" weight="bold" />
                        {item.label}
                      </span>
                      {item.badge !== undefined && (
                        <span className="tabular-nums rounded-md bg-[#0D5C57] px-2 py-0.5 text-[11px] font-bold text-white">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-3 border-t border-[#EFECE4] pt-4">
              {(isDemoMode || (backendMode === 'neon' && import.meta.env.VITE_DISABLE_QUICK_DEMO !== 'true')) && (
                <div>
                  <p className="text-xs font-semibold text-[#57534E] mb-1">Switch Demo User</p>
                  {renderAccountSelect(true)}
                </div>
              )}
              {currentUser && (
                <Button variant="outline" className="w-full" onClick={handleSignOut}>
                  <SignOut className="h-4 w-4" weight="bold" />
                  Sign Out
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-20 flex items-center justify-around border-t border-[#DFDBD2] bg-white/95 py-2 backdrop-blur-sm lg:hidden"
      >
        {[
          { to: '/dashboard', label: 'Home', icon: House },
          { to: '/browse', label: 'Registry', icon: Compass },
          { to: '/report-lost', label: 'Report', icon: FilePlus },
          { to: '/matches', label: 'Matches', icon: GitMerge, badge: pendingMatchesCount },
          { to: '/my-reports', label: 'Mine', icon: FolderOpen },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'relative flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium',
                  isActive ? 'text-[#0D5C57] font-semibold' : 'text-[#78756E]'
                )
              }
            >
              <Icon className="h-5 w-5" weight="bold" />
              <span>{item.label}</span>
              {item.badge ? (
                <span className="tabular-nums absolute right-0.5 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0D5C57] px-1 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
