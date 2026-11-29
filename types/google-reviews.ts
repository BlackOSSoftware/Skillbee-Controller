export interface GoogleSyncHistoryEntry {
  at: string;
  status: 'success' | 'error' | 'not_configured';
  fetched: number;
  inserted: number;
  updated: number;
  error: string | null;
}

export interface GoogleIntegrationStatus {
  accountId: string;
  locationId: string;
  configured: boolean;
  envConfigured: boolean;
  lastSyncAt: string | null;
  lastSyncStatus: 'never' | 'success' | 'error' | 'not_configured';
  lastSyncError: string | null;
  totalReviewCount: number;
  averageRating: number | null;
  lastSyncFetched: number;
  lastSyncInserted: number;
  lastSyncUpdated: number;
  syncHistory: GoogleSyncHistoryEntry[];
  updatedAt?: string;
}

export interface GoogleReviewItem {
  id: string;
  source: 'GOOGLE';
  externalReviewId: string;
  authorName: string;
  authorProfileImage: string | null;
  authorProfileUrl: string | null;
  reviewText: string;
  rating: number;
  publishedAt: string;
  googleMapsReviewUrl: string | null;
  sourceAttribution: string;
  isDeleted: boolean;
  lastSyncedAt: string;
  createdAt: string;
}

export interface GoogleReviewListParams {
  page?: number;
  limit?: number;
  search?: string;
  isDeleted?: 'true' | 'false';
  rating?: number;
}

export interface GoogleSyncResult {
  synced: number;
  fetched: number;
  inserted: number;
  updated: number;
  totalReviewCount: number;
  averageRating: number | null;
  lastSyncAt: string;
}

export interface UpdateGoogleSettingsInput {
  accountId?: string;
  locationId?: string;
}
