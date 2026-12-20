export type WasteCategory =
  | 'Cardboard'
  | 'Glass'
  | 'Metal'
  | 'Paper'
  | 'Plastic'
  | 'Trash';

export type ViewRoute =
  | 'home'
  | 'classifier'
  | 'metrics'
  | 'dashboard'
  | 'admin'
  | 'login'
  | 'register'
  | 'admin_login';

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: 'user' | 'admin';
}

export interface ClassificationLog {
  id: number;
  filename: string;
  prediction: string;
  confidence: number;
  feedback: 'Correct' | 'Incorrect' | null;
  timestamp: string;
  user_id: number | null;
}

export interface ClassificationResult {
  log_id: number;
  filename: string;
  label: WasteCategory;
  confidence: number;
  confidence_label: string;
  tip: string;
  all_scores: Record<string, number>;
  timestamp: string;
}

export interface AdminUserRow {
  id: number;
  username: string;
  email: string;
  role: 'admin' | 'user';
  created_at: string;
}

export interface AdminStats {
  total_logs: number;
  total_users: number;
  verified_count: number;
  reviewed_count: number;
  category_counts: Record<string, number>;
  classes: string[];
  recent_logs: ClassificationLog[];
  users: AdminUserRow[];
}

export const WASTE_CATEGORIES: WasteCategory[] = [
  'Cardboard',
  'Glass',
  'Metal',
  'Paper',
  'Plastic',
  'Trash',
];

export const CATEGORY_SUMMARY: Record<WasteCategory, string> = {
  Cardboard: 'Shipping boxes, cartons, kraft sheets',
  Glass: 'Clear bottles, food jars, containers',
  Metal: 'Aluminum cans, tin cans, foil trays',
  Paper: 'Office sheets, newspapers, printouts',
  Plastic: 'PET bottles, rigid jugs, clean tubs',
  Trash: 'Non-recyclable mixed or soiled waste',
};

export interface ReportRow {
  category: string;
  precision: string;
  recall: string;
  f1: string;
  support: number;
}

// Values directly from the repository's evaluation report
export const CLASSIFICATION_REPORT: ReportRow[] = [
  { category: 'Cardboard', precision: '0.96', recall: '0.96', f1: '0.96', support: 333 },
  { category: 'Glass', precision: '0.97', recall: '0.95', f1: '0.96', support: 375 },
  { category: 'Metal', precision: '0.95', recall: '0.95', f1: '0.95', support: 313 },
  { category: 'Paper', precision: '0.96', recall: '0.96', f1: '0.96', support: 348 },
  { category: 'Plastic', precision: '0.94', recall: '0.95', f1: '0.94', support: 344 },
  { category: 'Trash', precision: '0.97', recall: '0.98', f1: '0.97', support: 398 },
];

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
