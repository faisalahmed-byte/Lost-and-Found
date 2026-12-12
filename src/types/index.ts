export const ITEM_CATEGORIES = [
  'Electronics',
  'Wallets & Money',
  'ID Cards',
  'Bags',
  'Keys',
  'Books & Stationery',
  'Clothing',
  'Jewelry',
  'Accessories',
  'Other',
] as const;

export type ItemCategory = (typeof ITEM_CATEGORIES)[number];

export type ItemType = 'lost' | 'found';
export type ItemStatus = 'active' | 'matched' | 'recovered' | 'removed';
export type MatchStatus = 'pending' | 'verified' | 'dismissed' | 'recovered';
export type VerificationStatus = 'pending' | 'approved' | 'rejected';
export type UserRole = 'user' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  email?: string;
}

export interface ItemReport {
  id: string;
  user_id: string;
  item_type: ItemType;
  title: string;
  category: ItemCategory;
  description: string;
  image_url: string | null;
  color: string;
  brand: string;
  item_date: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  distinguishing_features: string;
  custody_location: string | null;
  contact_preference?: string | null;
  status: ItemStatus;
  created_at: string;
  updated_at: string;
  owner_profile?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;
}

export interface MatchingBreakdown {
  categoryScore: number;
  descriptionScore: number;
  titleScore: number;
  locationScore: number;
  dateScore: number;
  colorBrandScore: number;
  semanticProvider: 'gemini' | 'local-tfidf';
  reasons: string[];
}

export interface MatchRecord {
  id: string;
  lost_item_id: string;
  found_item_id: string;
  match_score: number;
  matching_reasons: MatchingBreakdown;
  status: MatchStatus;
  created_at: string;
  lost_item?: ItemReport;
  found_item?: ItemReport;
}

export interface AppNotification {
  id: string;
  user_id: string;
  match_id: string | null;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface VerificationRequest {
  id: string;
  match_id: string;
  requester_id: string;
  receiver_id: string;
  message: string;
  status: VerificationStatus;
  created_at: string;
  requester_profile?: Pick<Profile, 'id' | 'full_name' | 'avatar_url'>;
}

export interface NewItemInput {
  item_type: ItemType;
  title: string;
  category: ItemCategory;
  description: string;
  image_url: string | null;
  color: string;
  brand: string;
  item_date: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  distinguishing_features: string;
  custody_location?: string | null;
  contact_preference?: string | null;
}

export interface PlatformStats {
  itemsReported: number;
  itemsMatched: number;
  itemsRecovered: number;
}
