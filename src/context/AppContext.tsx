import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  buildInitialDemoMatches,
  DEMO_PROFILES,
  INITIAL_DEMO_ITEMS,
  INITIAL_DEMO_NOTIFICATIONS,
  INITIAL_DEMO_VERIFICATIONS,
} from '@/data/demoData';
import { findMatchesForItem } from '@/lib/matching';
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

const DEMO_STORAGE_KEY = 'lostandfound_demo_state_v1';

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

interface AppContextValue {
  isDemoMode: boolean;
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
  createReport: (input: NewItemInput) => Promise<{
    item?: ItemReport;
    matchesCreated: MatchRecord[];
    error?: string;
  }>;
  updateReport: (
    itemId: string,
    updates: Partial<NewItemInput>
  ) => Promise<{ item?: ItemReport; matchesCreated: number; error?: string }>;
  deleteReport: (itemId: string) => Promise<{ error?: string }>;
  markItemRecovered: (itemId: string) => Promise<{ error?: string }>;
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
  const isDemoMode = !isSupabaseConfigured;
  const [isLoading, setIsLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<Profile | null>(null);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [items, setItems] = useState<ItemReport[]>([]);
  const [matches, setMatches] = useState<MatchRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);

  const persistDemo = useCallback((next: DemoStoredState) => {
    try {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted environments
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

  useEffect(() => {
    if (isDemoMode) {
      loadDemoData();
      return;
    }

    loadSupabaseData();
    if (!supabase) return;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadSupabaseData();
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [isDemoMode, loadDemoData, loadSupabaseData]);

  // Supabase Realtime subscription for notifications & matches
  useEffect(() => {
    if (isDemoMode || !supabase || !currentUser) return;
    const client = supabase;

    const channel = client
      .channel(`user-realtime-${currentUser.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${currentUser.id}`,
        },
        () => {
          loadSupabaseData();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'matches',
        },
        () => {
          loadSupabaseData();
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, [isDemoMode, currentUser, loadSupabaseData]);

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
    if (isDemoMode) {
      const found = profiles.find((p) => p.email?.toLowerCase() === email.trim().toLowerCase());
      if (!found) {
        return { error: 'No demo account matches that email. Try elena.vance@university.edu or use quick demo sign-in.' };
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
      options: {
        data: { full_name: fullName.trim() },
      },
    });
    if (error) return { error: error.message };
    await loadSupabaseData();
    return {};
  };

  const signInWithGoogle = async (): Promise<{ error?: string }> => {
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

    if (isDemoMode || !supabase) {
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
    input: NewItemInput
  ): Promise<{ item?: ItemReport; matchesCreated: MatchRecord[]; error?: string }> => {
    if (!currentUser) {
      return { matchesCreated: [], error: 'Please sign in to submit a report.' };
    }

    const now = new Date().toISOString();

    if (isDemoMode) {
      const newItem: ItemReport = {
        id: `item-${input.item_type}-${Date.now()}`,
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

      // Keep unrelated matches + verified/recovered/dismissed matches; recalculate pending matches for this item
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

    // Remove pending matches involving this item that fell below threshold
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

  // ==================== MARK RECOVERED ====================
  const markItemRecovered = async (itemId: string): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Authentication required.' };
    const existing = items.find((i) => i.id === itemId);
    if (!existing) return { error: 'Report not found.' };
    if (existing.user_id !== currentUser.id && currentUser.role !== 'admin') {
      return { error: 'Security policy: You cannot mark another user’s report as recovered.' };
    }

    const now = new Date().toISOString();

    if (isDemoMode) {
      const nextItems = items.map((i) =>
        i.id === itemId ? { ...i, status: 'recovered' as const, updated_at: now } : i
      );
      const nextMatches = matches.map((m) =>
        m.lost_item_id === itemId || m.found_item_id === itemId
          ? { ...m, status: 'recovered' as const }
          : m
      );

      const affectedMatches = matches.filter(
        (m) => (m.lost_item_id === itemId || m.found_item_id === itemId) && m.status !== 'dismissed'
      );
      const recoveryNotifs: AppNotification[] = affectedMatches.map((m) => {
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
    const { error } = await supabase
      .from('items')
      .update({ status: 'recovered' })
      .eq('id', itemId);
    if (error) return { error: error.message };

    const relatedMatches = matches.filter(
      (m) => (m.lost_item_id === itemId || m.found_item_id === itemId) && m.status !== 'dismissed'
    );
    for (const m of relatedMatches) {
      await supabase.from('matches').update({ status: 'recovered' }).eq('id', m.id);
    }

    await loadSupabaseData();
    return {};
  };

  // ==================== MATCH ACTIONS & VERIFICATION ====================
  const dismissMatch = async (matchId: string): Promise<{ error?: string }> => {
    if (!currentUser) return { error: 'Authentication required.' };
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

    const now = new Date().toISOString();

    if (isDemoMode) {
      const nextVerifs = verifications.map((v) => (v.id === requestId ? { ...v, status } : v));
      const nextMatches =
        status === 'approved'
          ? matches.map((m) => (m.id === req.match_id ? { ...m, status: 'verified' as const } : m))
          : matches;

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
      setMatches(nextMatches);
      setNotifications(nextNotifs);
      syncDemoSnapshot({
        verifications: nextVerifs,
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
    return {
      itemsReported: visibleItems.length,
      itemsMatched: visibleMatches.filter((m) => m.status !== 'dismissed').length,
      itemsRecovered: visibleItems.filter((i) => i.status === 'recovered').length,
    };
  }, [items, visibleMatches]);

  const refreshData = useCallback(async () => {
    if (isDemoMode) loadDemoData();
    else await loadSupabaseData();
  }, [isDemoMode, loadDemoData, loadSupabaseData]);

  return (
    <AppContext.Provider
      value={{
        isDemoMode,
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
