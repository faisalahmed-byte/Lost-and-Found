import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildInitialDemoMatches,
  DEMO_PROFILES,
  INITIAL_DEMO_ITEMS,
  INITIAL_DEMO_NOTIFICATIONS,
  INITIAL_DEMO_VERIFICATIONS,
} from '@/data/demoData';
import { calculateMatchSync, findMatchesForItem } from '@/lib/matching';
import { validateImageFile } from '@/lib/privacy';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  AppNotification,
  ItemReport,
  ItemStatus,
  MatchRecord,
  NewItemInput,
  PlatformStats,
  Profile,
  VerificationRequest,
  VerificationStatus,
} from '@/types';

const DEMO_STORAGE_KEY = 'lostandfound_demo_state_v2';

export type BackendMode = 'neon' | 'supabase' | 'demo';

interface DemoStoredState {
  currentUserId: string | null;
  profiles: Profile[];
  items: ItemReport[];
  matches: MatchRecord[];
  notifications: AppNotification[];
  verifications: VerificationRequest[];
}

function createDefaultDemoState(): DemoStoredState {
  const items = INITIAL_DEMO_ITEMS;
  return {
    currentUserId: 'demo-user-1',
    profiles: DEMO_PROFILES,
    items,
    matches: buildInitialDemoMatches(items),
    notifications: INITIAL_DEMO_NOTIFICATIONS,
    verifications: INITIAL_DEMO_VERIFICATIONS,
  };
}

function loadDemoState(): DemoStoredState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createDefaultDemoState();
    const parsed = JSON.parse(raw) as DemoStoredState;
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.profiles)) {
      return createDefaultDemoState();
    }
    return parsed;
  } catch {
    return createDefaultDemoState();
  }
}

async function apiJson<T>(url: string, init?: RequestInit): Promise<{ data?: T; error?: string; status: number }> {
  try {
    const res = await fetch(url, {
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    const text = await res.text();
    const parsed = text ? (JSON.parse(text) as T & { error?: string }) : ({} as T & { error?: string });
    if (!res.ok) {
      return { status: res.status, error: parsed.error || `Request failed (${res.status})` };
    }
    return { status: res.status, data: parsed };
  } catch (err) {
    return {
      status: 0,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

interface AppContextValue {
  backendMode: BackendMode;
  backendReady: boolean;
  isDemoMode: boolean;
  aiAvailable: boolean;
  isLoading: boolean;
  currentUser: Profile | null;
  profiles: Profile[];
  items: ItemReport[];
  matches: MatchRecord[];
  notifications: AppNotification[];
  verifications: VerificationRequest[];
  unreadCount: number;
  platformStats: PlatformStats;
  // Auth
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (fullName: string, email: string, password: string) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<{ error?: string; message?: string }>;
  switchDemoUser: (profileId: string) => void;
  resetDemoData: () => void;
  // Profile
  updateProfile: (updates: { full_name: string; avatar_url?: string | null }) => Promise<{ error?: string }>;
  // Storage
  uploadItemImage: (file: File) => Promise<{ url?: string; error?: string }>;
  // Items & Matching
  createReport: (
    input: NewItemInput,
    options?: { targetMatchItemId?: string }
  ) => Promise<{
    item?: ItemReport;
    matchesCreated: MatchRecord[];
    error?: string;
  }>;
  updateReport: (
    itemId: string,
    updates: Partial<NewItemInput>
  ) => Promise<{ item?: ItemReport; matchesCreated: number; error?: string }>;
  deleteReport: (itemId: string) => Promise<{ error?: string }>;
  markItemRecovered: (itemId: string, matchId?: string) => Promise<{ error?: string }>;
  linkExistingMatch: (
    lostItemId: string,
    foundItemId: string
  ) => Promise<{ match?: MatchRecord; error?: string }>;
  // Matches & Verification
  dismissMatch: (matchId: string) => Promise<{ error?: string }>;
  submitVerificationRequest: (
    matchId: string,
    message: string
  ) => Promise<{ error?: string }>;
  respondToVerification: (
    requestId: string,
    status: Extract<VerificationStatus, 'approved' | 'rejected'>
  ) => Promise<{ error?: string }>;
  // Notifications
  markNotificationRead: (notificationId: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  // Admin
  adminSetItemStatus: (itemId: string, status: ItemStatus) => Promise<{ error?: string }>;
  adminDeleteItem: (itemId: string) => Promise<{ error?: string }>;
  refreshData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const isTestEnv = import.meta.env?.MODE === 'test';
  const [backendMode, setBackendMode] = useState<BackendMode>(
    !isTestEnv && isSupabaseConfigured ? 'supabase' : 'demo'
  );
  const [backendReady, setBackendReady] = useState<boolean>(isTestEnv);
  const [aiAvailable, setAiAvailable] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [publicStats, setPublicStats] = useState<PlatformStats | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);

  const isDemoMode = backendMode === 'demo';

  const persistDemo = useCallback((next: DemoStoredState) => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const hydrateMatches = useCallback(
    (rawMatches: MatchRecord[], allItems: ItemReport[]): MatchRecord[] => {
      const itemMap = new Map(allItems.map((i) => [i.id, i]));
      return rawMatches
        .map((m) => ({
          ...m,
          lost_item: itemMap.get(m.lost_item_id) ?? m.lost_item,
          found_item: itemMap.get(m.found_item_id) ?? m.found_item,
        }))
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    },
    []
  );

  const loadNeonData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [authRes, itemsRes] = await Promise.all([
        apiJson<{ user: Profile | null }>('/api/auth'),
        apiJson<{ items: ItemReport[]; stats?: PlatformStats }>('/api/items'),
      ]);

      const fetchedItems = itemsRes.data?.items ?? [];
      setItems(fetchedItems);
      if (itemsRes.data?.stats) {
        setPublicStats(itemsRes.data.stats);
      }

      const user = authRes.data?.user ?? null;
      setCurrentUser(user);

      if (user) {
        const [matchesRes, notifRes, verifRes, adminRes] = await Promise.all([
          apiJson<{ matches: MatchRecord[] }>('/api/matches'),
          apiJson<{ notifications: AppNotification[] }>('/api/notifications'),
          apiJson<{ verifications: VerificationRequest[] }>('/api/verifications'),
          user.role === 'admin'
            ? apiJson<{ profiles: Profile[] }>('/api/admin')
            : Promise.resolve({ status: 200, data: { profiles: [user] } }),
        ]);

        setMatches(hydrateMatches(matchesRes.data?.matches ?? [], fetchedItems));
        setNotifications(notifRes.data?.notifications ?? []);
        setVerifications(verifRes.data?.verifications ?? []);
        setProfiles(adminRes.data?.profiles ?? [user]);
      } else {
        setMatches([]);
        setNotifications([]);
        setVerifications([]);
        setProfiles([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [hydrateMatches]);

  const loadSupabaseData = useCallback(async () => {
    if (!supabase) return;
    setIsLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const authUser = session?.user ?? null;

      const [profilesRes, itemsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('items').select('*').order('created_at', { ascending: false }),
      ]);

      const fetchedProfiles = (profilesRes.data ?? []) as Profile[];
      const profileMap = new Map(fetchedProfiles.map((p) => [p.id, p]));

      const fetchedItems = ((itemsRes.data ?? []) as ItemReport[]).map((item) => ({
        ...item,
        owner_profile: profileMap.get(item.user_id)
          ? {
              id: profileMap.get(item.user_id)!.id,
              full_name: profileMap.get(item.user_id)!.full_name,
              avatar_url: profileMap.get(item.user_id)!.avatar_url,
            }
          : undefined,
      }));

      setProfiles(fetchedProfiles);
      setItems(fetchedItems);

      if (authUser) {
        const activeProfile =
          profileMap.get(authUser.id) ??
          ({
            id: authUser.id,
            full_name:
              (authUser.user_metadata?.full_name as string) ||
              authUser.email?.split('@')[0] ||
              'User',
            avatar_url: (authUser.user_metadata?.avatar_url as string) || null,
            role: 'user',
            created_at: new Date().toISOString(),
            email: authUser.email,
          } satisfies Profile);

        setCurrentUser({ ...activeProfile, email: authUser.email });

        const [matchesRes, notifRes, verifRes] = await Promise.all([
          supabase.from('matches').select('*').order('created_at', { ascending: false }),
          supabase
            .from('notifications')
            .select('*')
            .eq('user_id', authUser.id)
            .order('created_at', { ascending: false }),
          supabase.from('verification_requests').select('*').order('created_at', { ascending: false }),
        ]);

        const rawMatches = (matchesRes.data ?? []) as MatchRecord[];
        setMatches(hydrateMatches(rawMatches, fetchedItems));
        setNotifications((notifRes.data ?? []) as AppNotification[]);
        const rawVerifs = ((verifRes.data ?? []) as VerificationRequest[]).map((v) => ({
          ...v,
          requester_profile: profileMap.get(v.requester_id)
            ? {
                id: profileMap.get(v.requester_id)!.id,
                full_name: profileMap.get(v.requester_id)!.full_name,
                avatar_url: profileMap.get(v.requester_id)!.avatar_url,
              }
            : undefined,
        }));
        setVerifications(rawVerifs);
      } else {
        setCurrentUser(null);
        setMatches([]);
        setNotifications([]);
        setVerifications([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [hydrateMatches]);

  const loadDemoData = useCallback(() => {
    setIsLoading(true);
    const state = loadDemoState();
    const profileMap = new Map(state.profiles.map((p) => [p.id, p]));
    const itemsWithOwners = state.items.map((item) => ({
      ...item,
      owner_profile: profileMap.get(item.user_id)
        ? {
            id: profileMap.get(item.user_id)!.id,
            full_name: profileMap.get(item.user_id)!.full_name,
            avatar_url: profileMap.get(item.user_id)!.avatar_url,
          }
        : undefined,
    }));
    const user = state.currentUserId
      ? state.profiles.find((p) => p.id === state.currentUserId) ?? null
      : null;

    setProfiles(state.profiles);
    setItems(itemsWithOwners);
    setMatches(hydrateMatches(state.matches, itemsWithOwners));
    setNotifications(state.notifications);
    setVerifications(
      state.verifications.map((v) => ({
        ...v,
        requester_profile: profileMap.get(v.requester_id)
          ? {
              id: profileMap.get(v.requester_id)!.id,
              full_name: profileMap.get(v.requester_id)!.full_name,
              avatar_url: profileMap.get(v.requester_id)!.avatar_url,
            }
          : undefined,
      }))
    );
    setCurrentUser(user);
    setIsLoading(false);
  }, [hydrateMatches]);

  // Detect active backend (Neon API -> Supabase -> Demo Sandbox)
  useEffect(() => {
    if (isTestEnv) {
      setBackendMode('demo');
      setAiAvailable(false);
      loadDemoData();
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const health = await apiJson<{ mode: 'neon' | 'demo'; aiAvailable: boolean }>('/api/health');
        if (cancelled) return;

        if (health.data) {
          setAiAvailable(Boolean(health.data.aiAvailable));
          if (health.data.mode === 'neon') {
            setBackendMode('neon');
            await loadNeonData();
            return;
          }
        }

        if (isSupabaseConfigured) {
          setBackendMode('supabase');
          await loadSupabaseData();
        } else {
          setBackendMode('demo');
          loadDemoData();
        }
      } finally {
        if (!cancelled) setBackendReady(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isTestEnv, loadDemoData, loadNeonData, loadSupabaseData]);

  // Supabase auth & realtime listeners when running in supabase mode
  useEffect(() => {
    if (backendMode !== 'supabase' || !supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSupabaseData();
    });
    return () => {
      subscription.unsubscribe();
    };
  }, [backendMode, loadSupabaseData]);

  useEffect(() => {
    if (backendMode !== 'supabase' || !supabase || !currentUser) return;
    const client = supabase;
    const channel = client
      .channel(`user-realtime-${currentUser.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${currentUser.id}` },
        () => loadSupabaseData()
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => loadSupabaseData())
      .subscribe();
    return () => {
      client.removeChannel(channel);
    };
  }, [backendMode, currentUser, loadSupabaseData]);

  const syncDemoSnapshot = useCallback(
    (patch: Partial<DemoStoredState>) => {
      const current: DemoStoredState = {
        currentUserId: currentUser?.id ?? null,
        profiles,
        items,
        matches,
        notifications,
        verifications,
        ...patch,
      };
      persistDemo(current);
    },
    [currentUser, profiles, items, matches, notifications, verifications, persistDemo]
  );

  // ==================== AUTH ACTIONS ====================
  const signIn = async (email: string, password: string): Promise<{ error?: string }> => {
    if (backendMode === 'neon') {
      const res = await apiJson<{ user: Profile }>('/api/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'login', email, password }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    if (isDemoMode) {
      const found = profiles.find((p) => p.email?.toLowerCase() === email.trim().toLowerCase());
      if (!found) {
        return {
          error:
            'No demo account matches that email. Try abdulwasay@university.edu or use quick demo sign-in.',
        };
      }
      if (password.length < 4) {
        return { error: 'Password must be at least 4 characters.' };
      }
      setCurrentUser(found);
      syncDemoSnapshot({ currentUserId: found.id });
      return {};
    }

    if (!supabase) return { error: 'Supabase client is unavailable.' };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  const signUp = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<{ error?: string }> => {
    if (backendMode === 'neon') {
      const res = await apiJson<{ user: Profile }>('/api/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'signup', fullName, email, password }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    if (isDemoMode) {
      const exists = profiles.some((p) => p.email?.toLowerCase() === email.trim().toLowerCase());
      if (exists) {
        return { error: 'An account with this email already exists in Demo Mode.' };
      }
      const newProfile: Profile = {
        id: `demo-user-${Date.now()}`,
        full_name: fullName.trim(),
        avatar_url: null,
        role: 'user',
        created_at: new Date().toISOString(),
        email: email.trim(),
      };
      const nextProfiles = [newProfile, ...profiles];
      setProfiles(nextProfiles);
      setCurrentUser(newProfile);
      syncDemoSnapshot({ profiles: nextProfiles, currentUserId: newProfile.id });
      return {};
    }

    if (!supabase) return { error: 'Supabase client is unavailable.' };
    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  const signInWithGoogle = async (): Promise<{ error?: string }> => {
    if (backendMode === 'neon') {
      return { error: 'Use email & password sign-in with Neon database accounts.' };
    }
    if (isDemoMode) {
      const demoUser = profiles[0] ?? DEMO_PROFILES[0];
      setCurrentUser(demoUser);
      syncDemoSnapshot({ currentUserId: demoUser.id });
      return {};
    }
    if (!supabase) return { error: 'Supabase client is unavailable.' };
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) return { error: error.message };
    return {};
  };

  const signOut = async () => {
    if (backendMode === 'neon') {
      await apiJson('/api/auth', {
        method: 'POST',
        body: JSON.stringify({ action: 'logout' }),
      });
      setCurrentUser(null);
      setMatches([]);
      setNotifications([]);
      setVerifications([]);
      return;
    }
    if (isDemoMode) {
      setCurrentUser(null);
      syncDemoSnapshot({ currentUserId: null });
      return;
    }
    if (!supabase) return;
    await supabase.auth.signOut();
    setCurrentUser(null);
  };

  const sendPasswordReset = async (
    email: string
  ): Promise<{ error?: string; message?: string }> => {
    if (!email.trim()) return { error: 'Please enter your email address.' };
    if (backendMode === 'neon') {
      return {
        message: 'Contact your workspace admin or create a new account if you forgot your password.',
      };
    }
    if (isDemoMode) {
      return {
        message: `Demo Mode: A simulated password reset link has been generated for ${email.trim()}.`,
      };
    }
    if (!supabase) return { error: 'Supabase client is unavailable.' };
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) return { error: error.message };
    return { message: 'Password reset instructions sent to your email.' };
  };

  const switchDemoUser = (profileId: string) => {
    if (!isDemoMode) return;
    const target = profiles.find((p) => p.id === profileId) ?? null;
    setCurrentUser(target);
    syncDemoSnapshot({ currentUserId: target?.id ?? null });
  };

  const resetDemoData = () => {
    if (!isDemoMode) return;
    const fresh = createDefaultDemoState();
    persistDemo(fresh);
    loadDemoData();
  };

  // ==================== PROFILE ====================
  const updateProfile = async (updates: {
    full_name: string;
    avatar_url?: string | null;
  }): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'You must be logged in.' };
    const cleanName = updates.full_name.trim();
    if (cleanName.length < 2) return { error: 'Full name must be at least 2 characters.' };

    if (backendMode === 'neon') {
      const res = await apiJson<{ user: Profile }>('/api/auth', {
        method: 'POST',
        body: JSON.stringify({
          action: 'update-profile',
          fullName: cleanName,
          avatarUrl: updates.avatar_url,
        }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    if (isDemoMode) {
      const updatedUser: Profile = {
        ...currentUser,
        full_name: cleanName,
        avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : currentUser.avatar_url,
      };
      const nextProfiles = profiles.map((p) => (p.id === currentUser.id ? updatedUser : p));
      setCurrentUser(updatedUser);
      setProfiles(nextProfiles);
      syncDemoSnapshot({ profiles: nextProfiles });
      return {};
    }

    if (!supabase) return { error: 'Supabase client is unavailable.' };
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: cleanName,
        avatar_url: updates.avatar_url !== undefined ? updates.avatar_url : currentUser.avatar_url,
      })
      .eq('id', currentUser.id);
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  // ==================== IMAGE UPLOAD ====================
  const uploadItemImage = async (file: File): Promise<{ url?: string; error?: string }> => {
    const check = validateImageFile(file);
    if (!check.valid) return { error: check.error };

    // Both Demo Mode and Neon Postgres store base64 image data URLs cleanly (max 5 MB validated)
    if (backendMode !== 'supabase' || !supabase) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          resolve({ url: typeof reader.result === 'string' ? reader.result : undefined });
        };
        reader.onerror = () => resolve({ error: 'Failed to read image file.' });
        reader.readAsDataURL(file);
      });
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${currentUser?.id ?? 'anon'}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error } = await supabase.storage.from('item-images').upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });

    if (error) return { error: error.message };
    const { data } = supabase.storage.from('item-images').getPublicUrl(path);
    return { url: data.publicUrl };
  };

  // ==================== CREATE REPORT + AUTO MATCH ====================
  const createReport = async (
    input: NewItemInput,
    options?: { targetMatchItemId?: string }
  ): Promise<{ item?: ItemReport; matchesCreated: MatchRecord[]; error?: string }> => {
    if (!currentUser) {
      return { matchesCreated: [], error: 'Please sign in to submit a report.' };
    }

    if (backendMode === 'neon') {
      const res = await apiJson<{ item: ItemReport; matchesCreated: MatchRecord[] }>('/api/items', {
        method: 'POST',
        body: JSON.stringify({ ...input, targetMatchItemId: options?.targetMatchItemId }),
      });
      if (res.error || !res.data) {
        return { matchesCreated: [], error: res.error || 'Failed to save report.' };
      }

      // If user initiated a direct claim/found link for a specific registry item and score was <60%, link explicitly
      let matchesCreated = res.data.matchesCreated ?? [];
      if (options?.targetMatchItemId) {
        const target = items.find((i) => i.id === options.targetMatchItemId);
        if (target && target.user_id !== currentUser.id && target.item_type !== res.data.item.item_type) {
          const alreadyLinked = matchesCreated.some(
            (m) => m.lost_item_id === target.id || m.found_item_id === target.id
          );
          if (!alreadyLinked) {
            const lostItem = res.data.item.item_type === 'lost' ? res.data.item : target;
            const foundItem = res.data.item.item_type === 'found' ? res.data.item : target;
            const { score, breakdown } = calculateMatchSync(lostItem, foundItem);
            const linkRes = await apiJson<{ match: MatchRecord }>('/api/matches', {
              method: 'POST',
              body: JSON.stringify({
                lostItemId: lostItem.id,
                foundItemId: foundItem.id,
                score: Math.max(score, 65),
                breakdown: {
                  ...breakdown,
                  reasons: Array.from(new Set(['Direct claim link', ...breakdown.reasons])),
                },
              }),
            });
            if (linkRes.data?.match) {
              matchesCreated = [linkRes.data.match, ...matchesCreated];
            }
          }
        }
      }

      await loadNeonData();
      return { item: res.data.item, matchesCreated };
    }

    const now = new Date().toISOString();

    if (isDemoMode) {
      const cleanTitle = input.title.trim() || (input.image_url ? 'Reported Item (Photo Attached)' : 'Untitled Item');
      const cleanDesc = input.description.trim() || `Reported ${input.item_type} item: ${cleanTitle}`;
      const cleanLoc = input.location.trim() || 'Campus / Community';
      const newItem: ItemReport = {
        id: `item-${input.item_type}-${Date.now()}`,
        user_id: currentUser.id,
        item_type: input.item_type,
        title: cleanTitle,
        category: input.category,
        description: cleanDesc,
        image_url: input.image_url,
        color: input.color.trim(),
        brand: input.brand.trim(),
        item_date: input.item_date,
        location: cleanLoc,
        latitude: input.latitude,
        longitude: input.longitude,
        distinguishing_features: input.distinguishing_features.trim(),
        custody_location:
          input.item_type === 'found'
            ? input.custody_location?.trim() || 'With Finder (Coordinate after verification)'
            : null,
        contact_preference: input.contact_preference || 'in_app',
        status: 'active',
        created_at: now,
        updated_at: now,
        owner_profile: {
          id: currentUser.id,
          full_name: currentUser.full_name,
          avatar_url: currentUser.avatar_url,
        },
      };

      const nextItems = [newItem, ...items];
      const candidates = await findMatchesForItem(newItem, nextItems, { useRemoteSemantic: true });

      const newMatches: MatchRecord[] = [];
      const newNotifications: AppNotification[] = [];

      for (const c of candidates) {
        const duplicate = matches.some(
          (m) => m.lost_item_id === c.lostItem.id && m.found_item_id === c.foundItem.id
        );
        if (duplicate) continue;

        const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const matchRec: MatchRecord = {
          id: matchId,
          lost_item_id: c.lostItem.id,
          found_item_id: c.foundItem.id,
          match_score: c.score,
          matching_reasons: c.breakdown,
          status: 'pending',
          created_at: now,
          lost_item: c.lostItem,
          found_item: c.foundItem,
        };
        newMatches.push(matchRec);

        newNotifications.push(
          {
            id: `notif-${Date.now()}-l-${Math.random().toString(36).slice(2, 5)}`,
            user_id: c.lostItem.user_id,
            match_id: matchId,
            title: `AI Match Found (${Math.round(c.score)}%)`,
            message: `Found item "${c.foundItem.title}" may match your lost "${c.lostItem.title}".`,
            is_read: false,
            created_at: now,
          },
          {
            id: `notif-${Date.now()}-f-${Math.random().toString(36).slice(2, 5)}`,
            user_id: c.foundItem.user_id,
            match_id: matchId,
            title: `AI Match Found (${Math.round(c.score)}%)`,
            message: `Your found item "${c.foundItem.title}" matches a lost report for "${c.lostItem.title}".`,
            is_read: false,
            created_at: now,
          }
        );
      }

      // Direct claim link if initiated from a specific item in Property Registry
      if (options?.targetMatchItemId) {
        const target = items.find((i) => i.id === options.targetMatchItemId);
        if (target && target.user_id !== currentUser.id && target.item_type !== newItem.item_type) {
          const lostItem = newItem.item_type === 'lost' ? newItem : target;
          const foundItem = newItem.item_type === 'found' ? newItem : target;
          const already = newMatches.some(
            (m) => m.lost_item_id === lostItem.id && m.found_item_id === foundItem.id
          );
          if (!already) {
            const { score, breakdown } = calculateMatchSync(lostItem, foundItem);
            const matchId = `match-${Date.now()}-direct`;
            const directMatch: MatchRecord = {
              id: matchId,
              lost_item_id: lostItem.id,
              found_item_id: foundItem.id,
              match_score: Math.max(score, 65),
              matching_reasons: {
                ...breakdown,
                reasons: Array.from(new Set(['Direct claim link', ...breakdown.reasons])),
              },
              status: 'pending',
              created_at: now,
              lost_item: lostItem,
              found_item: foundItem,
            };
            newMatches.unshift(directMatch);
            newNotifications.push({
              id: `notif-${Date.now()}-direct`,
              user_id: target.user_id,
              match_id: matchId,
              title: 'Direct Claim Match Linked',
              message: `Someone submitted a matching ${newItem.item_type} report for "${target.title}".`,
              is_read: false,
              created_at: now,
            });
          }
        }
      }

      const nextMatches = [...newMatches, ...matches];
      const nextNotifications = [...newNotifications, ...notifications];

      setItems(nextItems);
      setMatches(hydrateMatches(nextMatches, nextItems));
      setNotifications(nextNotifications);
      syncDemoSnapshot({
        items: nextItems,
        matches: nextMatches,
        notifications: nextNotifications,
      });

      return { item: newItem, matchesCreated: newMatches };
    }

    // LIVE SUPABASE MODE
    if (!supabase) return { matchesCreated: [], error: 'Supabase unavailable.' };

    const { data: inserted, error } = await supabase
      .from('items')
      .insert({
        user_id: currentUser.id,
        item_type: input.item_type,
        title: input.title.trim(),
        category: input.category,
        description: input.description.trim(),
        image_url: input.image_url,
        color: input.color.trim(),
        brand: input.brand.trim(),
        item_date: input.item_date,
        location: input.location.trim(),
        latitude: input.latitude,
        longitude: input.longitude,
        distinguishing_features: input.distinguishing_features.trim(),
        custody_location: input.custody_location?.trim() || null,
        contact_preference: input.contact_preference || 'in_app',
        status: 'active',
      })
      .select('*')
      .single();

    if (error || !inserted) {
      return { matchesCreated: [], error: error?.message || 'Failed to save report.' };
    }

    const newItem = inserted as ItemReport;
    const allItems = [newItem, ...items];
    const candidates = await findMatchesForItem(newItem, allItems, { useRemoteSemantic: true });
    const createdMatches: MatchRecord[] = [];

    for (const c of candidates) {
      const { data: insertedMatch } = await supabase
        .from('matches')
        .upsert(
          {
            lost_item_id: c.lostItem.id,
            found_item_id: c.foundItem.id,
            match_score: c.score,
            matching_reasons: c.breakdown,
            status: 'pending',
          },
          { onConflict: 'lost_item_id,found_item_id' }
        )
        .select('*')
        .single();

      if (insertedMatch) {
        const m = insertedMatch as MatchRecord;
        createdMatches.push({ ...m, lost_item: c.lostItem, found_item: c.foundItem });
        await supabase.from('notifications').insert([
          {
            user_id: c.lostItem.user_id,
            match_id: m.id,
            title: `AI Match Found (${Math.round(c.score)}%)`,
            message: `Found item "${c.foundItem.title}" may match your lost "${c.lostItem.title}".`,
          },
          {
            user_id: c.foundItem.user_id,
            match_id: m.id,
            title: `AI Match Found (${Math.round(c.score)}%)`,
            message: `Your found item "${c.foundItem.title}" matches a lost report for "${c.lostItem.title}".`,
          },
        ]);
      }
    }

    await loadSupabaseData();
    return { item: newItem, matchesCreated: createdMatches };
  };

  // ==================== LINK EXISTING ITEMS INTO A MATCH ====================
  const linkExistingMatch = async (
    lostItemId: string,
    foundItemId: string
  ): Promise<{ match?: MatchRecord; error?: string }> => {
    if (!currentUser) return { error: 'Please sign in first.' };

    const existing = matches.find(
      (m) => m.lost_item_id === lostItemId && m.found_item_id === foundItemId
    );
    if (existing) return { match: existing };

    const lostItem = items.find((i) => i.id === lostItemId);
    const foundItem = items.find((i) => i.id === foundItemId);
    if (!lostItem || !foundItem) return { error: 'Selected reports could not be found.' };

    const { score, breakdown } = calculateMatchSync(lostItem, foundItem);
    const linkScore = Math.max(score, 65);
    const linkBreakdown = {
      ...breakdown,
      reasons: Array.from(new Set(['Direct claim link', ...breakdown.reasons])),
    };

    if (backendMode === 'neon') {
      const res = await apiJson<{ match: MatchRecord }>('/api/matches', {
        method: 'POST',
        body: JSON.stringify({
          lostItemId,
          foundItemId,
          score: linkScore,
          breakdown: linkBreakdown,
        }),
      });
      if (res.error || !res.data?.match) return { error: res.error || 'Could not link match.' };
      await loadNeonData();
      return { match: { ...res.data.match, lost_item: lostItem, found_item: foundItem } };
    }

    const now = new Date().toISOString();
    if (isDemoMode) {
      const newMatch: MatchRecord = {
        id: `match-${Date.now()}-link`,
        lost_item_id: lostItemId,
        found_item_id: foundItemId,
        match_score: linkScore,
        matching_reasons: linkBreakdown,
        status: 'pending',
        created_at: now,
        lost_item: lostItem,
        found_item: foundItem,
      };
      const nextMatches = [newMatch, ...matches];
      setMatches(hydrateMatches(nextMatches, items));
      syncDemoSnapshot({ matches: nextMatches });
      return { match: newMatch };
    }

    if (!supabase) return { error: 'Supabase unavailable.' };
    const { data, error } = await supabase
      .from('matches')
      .upsert(
        {
          lost_item_id: lostItemId,
          found_item_id: foundItemId,
          match_score: linkScore,
          matching_reasons: linkBreakdown,
          status: 'pending',
        },
        { onConflict: 'lost_item_id,found_item_id' }
      )
      .select('*')
      .single();
    if (error || !data) return { error: error?.message || 'Could not link match.' };
    await loadSupabaseData();
    return { match: { ...(data as MatchRecord), lost_item: lostItem, found_item: foundItem } };
  };

  // ==================== UPDATE REPORT + RECALCULATE MATCHES ====================
  const updateReport = async (
    itemId: string,
    updates: Partial<NewItemInput>
  ): Promise<{ item?: ItemReport; matchesCreated: number; error?: string }> => {
    if (!currentUser) return { matchesCreated: 0, error: 'Authentication required.' };
    const existing = items.find((i) => i.id === itemId);
    if (!existing) return { matchesCreated: 0, error: 'Report not found.' };
    if (existing.user_id !== currentUser.id && currentUser.role !== 'admin') {
      return { matchesCreated: 0, error: 'You can only edit your own reports.' };
    }

    if (backendMode === 'neon') {
      const res = await apiJson<{ item: ItemReport; matchesCreated: number }>('/api/items', {
        method: 'PATCH',
        body: JSON.stringify({ id: itemId, updates }),
      });
      if (res.error || !res.data) {
        return { matchesCreated: 0, error: res.error || 'Failed to update report.' };
      }
      await loadNeonData();
      return { item: res.data.item, matchesCreated: res.data.matchesCreated };
    }

    const updatedItem: ItemReport = {
      ...existing,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (isDemoMode) {
      const nextItems = items.map((i) => (i.id === itemId ? updatedItem : i));
      const candidates = await findMatchesForItem(updatedItem, nextItems, {
        useRemoteSemantic: false,
      });

      const candidateMap = new Map(
        candidates.map((c) => [`${c.lostItem.id}::${c.foundItem.id}`, c])
      );

      const retainedMatches = matches.filter((m) => {
        const involvesItem = m.lost_item_id === itemId || m.found_item_id === itemId;
        if (!involvesItem) return true;
        if (m.status !== 'pending') return true;
        return candidateMap.has(`${m.lost_item_id}::${m.found_item_id}`);
      });

      const updatedMatches = retainedMatches.map((m) => {
        const key = `${m.lost_item_id}::${m.found_item_id}`;
        const hit = candidateMap.get(key);
        if (hit && m.status === 'pending') {
          return {
            ...m,
            match_score: hit.score,
            matching_reasons: hit.breakdown,
          };
        }
        return m;
      });

      let createdCount = 0;
      const newNotifs: AppNotification[] = [];
      const now = new Date().toISOString();

      for (const c of candidates) {
        const exists = updatedMatches.some(
          (m) => m.lost_item_id === c.lostItem.id && m.found_item_id === c.foundItem.id
        );
        if (!exists) {
          createdCount++;
          const matchId = `match-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
          updatedMatches.unshift({
            id: matchId,
            lost_item_id: c.lostItem.id,
            found_item_id: c.foundItem.id,
            match_score: c.score,
            matching_reasons: c.breakdown,
            status: 'pending',
            created_at: now,
            lost_item: c.lostItem,
            found_item: c.foundItem,
          });
          newNotifs.push({
            id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            user_id: updatedItem.user_id === c.lostItem.user_id ? c.foundItem.user_id : c.lostItem.user_id,
            match_id: matchId,
            title: `Updated Report Matched (${Math.round(c.score)}%)`,
            message: `An updated report "${updatedItem.title}" now matches your item.`,
            is_read: false,
            created_at: now,
          });
        }
      }

      const nextNotifications = [...newNotifs, ...notifications];
      setItems(nextItems);
      setMatches(hydrateMatches(updatedMatches, nextItems));
      setNotifications(nextNotifications);
      syncDemoSnapshot({
        items: nextItems,
        matches: updatedMatches,
        notifications: nextNotifications,
      });

      return { item: updatedItem, matchesCreated: createdCount };
    }

    if (!supabase) return { matchesCreated: 0, error: 'Supabase unavailable.' };

    const { data: dbUpdated, error } = await supabase
      .from('items')
      .update({
        title: updatedItem.title,
        category: updatedItem.category,
        description: updatedItem.description,
        image_url: updatedItem.image_url,
        color: updatedItem.color,
        brand: updatedItem.brand,
        item_date: updatedItem.item_date,
        location: updatedItem.location,
        latitude: updatedItem.latitude,
        longitude: updatedItem.longitude,
        distinguishing_features: updatedItem.distinguishing_features,
        custody_location: updatedItem.custody_location,
      })
      .eq('id', itemId)
      .select('*')
      .single();

    if (error || !dbUpdated) {
      return { matchesCreated: 0, error: error?.message || 'Failed to update report.' };
    }

    const nextItems = items.map((i) => (i.id === itemId ? (dbUpdated as ItemReport) : i));
    const candidates = await findMatchesForItem(dbUpdated as ItemReport, nextItems, {
      useRemoteSemantic: false,
    });

    const validKeys = new Set(candidates.map((c) => `${c.lostItem.id}::${c.foundItem.id}`));
    const stalePending = matches.filter(
      (m) =>
        (m.lost_item_id === itemId || m.found_item_id === itemId) &&
        m.status === 'pending' &&
        !validKeys.has(`${m.lost_item_id}::${m.found_item_id}`)
    );
    for (const stale of stalePending) {
      await supabase.from('matches').delete().eq('id', stale.id);
    }

    let createdCount = 0;
    for (const c of candidates) {
      const existingMatch = matches.find(
        (m) => m.lost_item_id === c.lostItem.id && m.found_item_id === c.foundItem.id
      );
      if (existingMatch) {
        if (existingMatch.status === 'pending') {
          await supabase
            .from('matches')
            .update({ match_score: c.score, matching_reasons: c.breakdown })
            .eq('id', existingMatch.id);
        }
      } else {
        createdCount++;
        await supabase.from('matches').insert({
          lost_item_id: c.lostItem.id,
          found_item_id: c.foundItem.id,
          match_score: c.score,
          matching_reasons: c.breakdown,
          status: 'pending',
        });
      }
    }

    await loadSupabaseData();
    return { item: dbUpdated as ItemReport, matchesCreated: createdCount };
  };

  // ==================== DELETE REPORT ====================
  const deleteReport = async (itemId: string): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Authentication required.' };
    const existing = items.find((i) => i.id === itemId);
    if (!existing) return { error: 'Report not found.' };
    if (existing.user_id !== currentUser.id && currentUser.role !== 'admin') {
      return { error: 'You can only delete your own reports.' };
    }

    if (backendMode === 'neon') {
      const res = await apiJson(`/api/items?id=${encodeURIComponent(itemId)}`, { method: 'DELETE' });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    if (isDemoMode) {
      const nextItems = items.filter((i) => i.id !== itemId);
      const removedMatchIds = new Set(
        matches
          .filter((m) => m.lost_item_id === itemId || m.found_item_id === itemId)
          .map((m) => m.id)
      );
      const nextMatches = matches.filter((m) => !removedMatchIds.has(m.id));
      const nextNotifs = notifications.filter((n) => !n.match_id || !removedMatchIds.has(n.match_id));
      setItems(nextItems);
      setMatches(nextMatches);
      setNotifications(nextNotifs);
      syncDemoSnapshot({ items: nextItems, matches: nextMatches, notifications: nextNotifs });
      return {};
    }

    if (!supabase) return { error: 'Supabase unavailable.' };
    const { error } = await supabase.from('items').delete().eq('id', itemId);
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  // ==================== CLOSED-LOOP RECOVERY ====================
  const markItemRecovered = async (itemId: string, matchId?: string): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Authentication required.' };
    const existing = items.find((i) => i.id === itemId);
    if (!existing) return { error: 'Report not found.' };

    // Also allow the verified counterpart owner in a verified match to confirm recovery
    const verifiedPartnerMatch = matches.find(
      (m) =>
        m.status === 'verified' &&
        (m.lost_item_id === itemId || m.found_item_id === itemId) &&
        (m.lost_item?.user_id === currentUser.id || m.found_item?.user_id === currentUser.id)
    );
    if (
      existing.user_id !== currentUser.id &&
      currentUser.role !== 'admin' &&
      !verifiedPartnerMatch
    ) {
      return { error: 'Security policy: You cannot mark another user’s report as recovered.' };
    }

    if (backendMode === 'neon') {
      const res = await apiJson('/api/recover', {
        method: 'POST',
        body: JSON.stringify({ itemId, matchId }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    const now = new Date().toISOString();

    if (isDemoMode) {
      const relatedMatches = matches.filter(
        (m) => (m.lost_item_id === itemId || m.found_item_id === itemId) && m.status !== 'dismissed'
      );

      if (currentUser.role !== 'admin' && relatedMatches.length > 0) {
        const hasVerified = relatedMatches.some(
          (m) => m.status === 'verified' && (!matchId || m.id === matchId)
        );
        if (!hasVerified) {
          return {
            error: 'Ownership verification must be approved before marking an active match as recovered.',
          };
        }
      }

      const recoveredItemIds = new Set<string>([itemId]);
      const recoveredMatchIds = new Set<string>();
      const dismissedMatchIds = new Set<string>();

      for (const m of relatedMatches) {
        const shouldRecoverMatch = matchId ? m.id === matchId : m.status === 'verified' || relatedMatches.length === 1;
        if (shouldRecoverMatch) {
          recoveredMatchIds.add(m.id);
          recoveredItemIds.add(m.lost_item_id);
          recoveredItemIds.add(m.found_item_id);
        } else if (m.status === 'pending') {
          dismissedMatchIds.add(m.id);
        }
      }

      const nextItems = items.map((i) =>
        recoveredItemIds.has(i.id) ? { ...i, status: 'recovered' as const, updated_at: now } : i
      );
      const nextMatches = matches.map((m) => {
        if (recoveredMatchIds.has(m.id)) return { ...m, status: 'recovered' as const };
        if (dismissedMatchIds.has(m.id)) return { ...m, status: 'dismissed' as const };
        return m;
      });

      const recoveryNotifs: AppNotification[] = relatedMatches
        .filter((m) => recoveredMatchIds.has(m.id))
        .map((m) => {
          const otherUserId =
            m.lost_item?.user_id === currentUser.id ? m.found_item?.user_id : m.lost_item?.user_id;
          return {
            id: `notif-rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            user_id: otherUserId || currentUser.id,
            match_id: m.id,
            title: 'Item Marked as Recovered!',
            message: `"${existing.title}" has been marked as recovered. Thank you for helping the community!`,
            is_read: false,
            created_at: now,
          };
        });

      const nextNotifications = [...recoveryNotifs, ...notifications];
      setItems(nextItems);
      setMatches(hydrateMatches(nextMatches, nextItems));
      setNotifications(nextNotifications);
      syncDemoSnapshot({
        items: nextItems,
        matches: nextMatches,
        notifications: nextNotifications,
      });
      return {};
    }

    if (!supabase) return { error: 'Supabase unavailable.' };
    const relatedMatches = matches.filter(
      (m) => (m.lost_item_id === itemId || m.found_item_id === itemId) && m.status !== 'dismissed'
    );
    const recoveredItemIds = new Set<string>([itemId]);
    for (const m of relatedMatches) {
      if ((matchId && m.id === matchId) || m.status === 'verified' || relatedMatches.length === 1) {
        recoveredItemIds.add(m.lost_item_id);
        recoveredItemIds.add(m.found_item_id);
        await supabase.from('matches').update({ status: 'recovered' }).eq('id', m.id);
      }
    }
    for (const id of recoveredItemIds) {
      await supabase.from('items').update({ status: 'recovered' }).eq('id', id);
    }

    await loadSupabaseData();
    return {};
  };

  // ==================== MATCH ACTIONS & VERIFICATION ====================
  const dismissMatch = async (matchId: string): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Authentication required.' };
    if (currentUser.role !== 'admin') {
      return { error: 'Only administrators can dismiss AI matches.' };
    }
    if (backendMode === 'neon') {
      const res = await apiJson('/api/matches', {
        method: 'PATCH',
        body: JSON.stringify({ matchId, status: 'dismissed' }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }
    if (isDemoMode) {
      const nextMatches = matches.map((m) =>
        m.id === matchId ? { ...m, status: 'dismissed' as const } : m
      );
      setMatches(nextMatches);
      syncDemoSnapshot({ matches: nextMatches });
      return {};
    }
    if (!supabase) return { error: 'Supabase unavailable.' };
    const { error } = await supabase
      .from('matches')
      .update({ status: 'dismissed' })
      .eq('id', matchId);
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  const submitVerificationRequest = async (
    matchId: string,
    message: string
  ): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Please sign in to submit verification.' };
    const trimmed = message.trim();
    if (trimmed.length < 5) {
      return { error: 'Please include at least 5 characters describing ownership proof.' };
    }

    if (backendMode === 'neon') {
      const res = await apiJson('/api/verifications', {
        method: 'POST',
        body: JSON.stringify({ matchId, message: trimmed }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    const match = matches.find((m) => m.id === matchId);
    if (!match || !match.lost_item || !match.found_item) {
      return { error: 'Match record not found.' };
    }

    const receiverId =
      match.lost_item.user_id === currentUser.id
        ? match.found_item.user_id
        : match.lost_item.user_id;

    if (receiverId === currentUser.id) {
      return { error: 'Cannot send a verification request to yourself.' };
    }

    const now = new Date().toISOString();

    if (isDemoMode) {
      const req: VerificationRequest = {
        id: `ver-${Date.now()}`,
        match_id: matchId,
        requester_id: currentUser.id,
        receiver_id: receiverId,
        message: trimmed,
        status: 'pending',
        created_at: now,
        requester_profile: {
          id: currentUser.id,
          full_name: currentUser.full_name,
          avatar_url: currentUser.avatar_url,
        },
      };

      const notif: AppNotification = {
        id: `notif-ver-${Date.now()}`,
        user_id: receiverId,
        match_id: matchId,
        title: 'New Ownership Verification Request',
        message: `A user submitted ownership details for "${match.found_item.title}". Review and respond in Match Details.`,
        is_read: false,
        created_at: now,
      };

      const nextVerifs = [req, ...verifications];
      const nextNotifs = [notif, ...notifications];
      setVerifications(nextVerifs);
      setNotifications(nextNotifs);
      syncDemoSnapshot({ verifications: nextVerifs, notifications: nextNotifs });
      return {};
    }

    if (!supabase) return { error: 'Supabase unavailable.' };
    const { error } = await supabase.from('verification_requests').insert({
      match_id: matchId,
      requester_id: currentUser.id,
      receiver_id: receiverId,
      message: trimmed,
      status: 'pending',
    });
    if (error) return { error: error.message };

    await supabase.from('notifications').insert({
      user_id: receiverId,
      match_id: matchId,
      title: 'New Ownership Verification Request',
      message: `A user submitted ownership details for "${match.found_item.title}".`,
    });

    await loadSupabaseData();
    return {};
  };

  const respondToVerification = async (
    requestId: string,
    status: Extract<VerificationStatus, 'approved' | 'rejected'>
  ): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Authentication required.' };
    const req = verifications.find((v) => v.id === requestId);
    if (!req) return { error: 'Verification request not found.' };
    if (req.receiver_id !== currentUser.id && currentUser.role !== 'admin') {
      return { error: 'Only the receiving party can approve or decline this request.' };
    }

    if (backendMode === 'neon') {
      const res = await apiJson('/api/verifications', {
        method: 'PATCH',
        body: JSON.stringify({ requestId, status }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }

    const now = new Date().toISOString();

    if (isDemoMode) {
      const nextVerifs = verifications.map((v) => (v.id === requestId ? { ...v, status } : v));
      const targetMatch = matches.find((m) => m.id === req.match_id);
      const nextMatches =
        status === 'approved'
          ? matches.map((m) => (m.id === req.match_id ? { ...m, status: 'verified' as const } : m))
          : matches;
      const nextItems =
        status === 'approved' && targetMatch
          ? items.map((i) =>
              (i.id === targetMatch.lost_item_id || i.id === targetMatch.found_item_id) &&
              i.status === 'active'
                ? { ...i, status: 'matched' as const, updated_at: now }
                : i
            )
          : items;

      const notif: AppNotification = {
        id: `notif-resp-${Date.now()}`,
        user_id: req.requester_id,
        match_id: req.match_id,
        title:
          status === 'approved'
            ? 'Ownership Verification Approved!'
            : 'Verification Request Declined',
        message:
          status === 'approved'
            ? 'Your verification details were confirmed! Custody and pickup instructions are now unlocked.'
            : 'The finder could not confirm ownership from those details.',
        is_read: false,
        created_at: now,
      };

      const nextNotifs = [notif, ...notifications];
      setVerifications(nextVerifs);
      setItems(nextItems);
      setMatches(hydrateMatches(nextMatches, nextItems));
      setNotifications(nextNotifs);
      syncDemoSnapshot({
        verifications: nextVerifs,
        items: nextItems,
        matches: nextMatches,
        notifications: nextNotifs,
      });
      return {};
    }

    if (!supabase) return { error: 'Supabase unavailable.' };
    const { error } = await supabase
      .from('verification_requests')
      .update({ status })
      .eq('id', requestId);
    if (error) return { error: error.message };

    if (status === 'approved') {
      await supabase.from('matches').update({ status: 'verified' }).eq('id', req.match_id);
      const targetMatch = matches.find((m) => m.id === req.match_id);
      if (targetMatch) {
        await supabase
          .from('items')
          .update({ status: 'matched' })
          .in('id', [targetMatch.lost_item_id, targetMatch.found_item_id]);
      }
    }

    await supabase.from('notifications').insert({
      user_id: req.requester_id,
      match_id: req.match_id,
      title:
        status === 'approved'
          ? 'Ownership Verification Approved!'
          : 'Verification Request Declined',
      message:
        status === 'approved'
          ? 'Your ownership claim was approved! Custody details are now unlocked.'
          : 'The finder could not verify ownership from your message.',
    });

    await loadSupabaseData();
    return {};
  };

  // ==================== NOTIFICATIONS ====================
  const markNotificationRead = async (notificationId: string) => {
    if (backendMode === 'neon') {
      await apiJson('/api/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ notificationId }),
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
      );
      return;
    }
    if (isDemoMode) {
      const nextNotifs = notifications.map((n) =>
        n.id === notificationId ? { ...n, is_read: true } : n
      );
      setNotifications(nextNotifs);
      syncDemoSnapshot({ notifications: nextNotifs });
      return;
    }
    if (!supabase) return;
    await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, is_read: true } : n))
    );
  };

  const markAllNotificationsRead = async () => {
    if (!currentUser) return;
    if (backendMode === 'neon') {
      await apiJson('/api/notifications', {
        method: 'PATCH',
        body: JSON.stringify({ markAll: true }),
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      return;
    }
    if (isDemoMode) {
      const nextNotifs = notifications.map((n) =>
        n.user_id === currentUser.id ? { ...n, is_read: true } : n
      );
      setNotifications(nextNotifs);
      syncDemoSnapshot({ notifications: nextNotifs });
      return;
    }
    if (!supabase) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', currentUser.id)
      .eq('is_read', false);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  // ==================== ADMIN ====================
  const adminSetItemStatus = async (
    itemId: string,
    status: ItemStatus
  ): Promise<{ error?: string }> => {
    if (currentUser?.role !== 'admin') return { error: 'Admin access required.' };
    if (backendMode === 'neon') {
      const res = await apiJson('/api/admin', {
        method: 'PATCH',
        body: JSON.stringify({ itemId, status }),
      });
      if (res.error) return { error: res.error };
      await loadNeonData();
      return {};
    }
    if (isDemoMode) {
      const nextItems = items.map((i) =>
        i.id === itemId ? { ...i, status, updated_at: new Date().toISOString() } : i
      );
      setItems(nextItems);
      setMatches(hydrateMatches(matches, nextItems));
      syncDemoSnapshot({ items: nextItems });
      return {};
    }
    if (!supabase) return { error: 'Supabase unavailable.' };
    const { error } = await supabase.from('items').update({ status }).eq('id', itemId);
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  const adminDeleteItem = async (itemId: string): Promise<{ error?: string }> => {
    if (currentUser?.role !== 'admin') return { error: 'Admin access required.' };
    return deleteReport(itemId);
  };

  const userNotifications = useMemo(
    () => (currentUser ? notifications.filter((n) => n.user_id === currentUser.id) : []),
    [notifications, currentUser]
  );

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.is_read).length,
    [userNotifications]
  );

  const visibleMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.lost_item?.status !== 'removed' && m.found_item?.status !== 'removed'
      ),
    [matches]
  );

  const platformStats = useMemo<PlatformStats>(() => {
    const visibleItems = items.filter((i) => i.status !== 'removed');
    const localMatched = visibleMatches.filter((m) => m.status !== 'dismissed').length;
    return {
      itemsReported: publicStats && !currentUser ? publicStats.itemsReported : visibleItems.length,
      itemsMatched:
        publicStats && backendMode === 'neon' && currentUser?.role !== 'admin'
          ? Math.max(localMatched, publicStats.itemsMatched)
          : localMatched,
      itemsRecovered:
        publicStats && !currentUser
          ? publicStats.itemsRecovered
          : visibleItems.filter((i) => i.status === 'recovered').length,
    };
  }, [items, visibleMatches, publicStats, currentUser, backendMode]);

  const refreshData = useCallback(async () => {
    if (backendMode === 'neon') await loadNeonData();
    else if (backendMode === 'supabase') await loadSupabaseData();
    else loadDemoData();
  }, [backendMode, loadDemoData, loadNeonData, loadSupabaseData]);

  return (
    <AppContext.Provider
      value={{
        backendMode,
        backendReady,
        isDemoMode,
        aiAvailable,
        isLoading,
        currentUser,
        profiles,
        items,
        matches: visibleMatches,
        notifications: userNotifications,
        verifications,
        unreadCount,
        platformStats,
        signIn,
        signUp,
        signInWithGoogle,
        signOut,
        sendPasswordReset,
        switchDemoUser,
        resetDemoData,
        updateProfile,
        uploadItemImage,
        createReport,
        updateReport,
        deleteReport,
        markItemRecovered,
        linkExistingMatch,
        dismissMatch,
        submitVerificationRequest,
        respondToVerification,
        markNotificationRead,
        markAllNotificationsRead,
        adminSetItemStatus,
        adminDeleteItem,
        refreshData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
