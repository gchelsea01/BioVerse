// Shapes of the admin API, taken from the Go handlers in bioverse-backend.

export type ProjectCategory = 'coral' | 'mangrove' | 'tree';
export type ProjectStatus =
  | 'draft'
  | 'open_for_donation'
  | 'fully_funded'
  | 'planting'
  | 'monitoring'
  | 'completed'
  | 'cancelled';
export type HealthStatus = 'healthy' | 'stressed' | 'bleaching' | 'diseased' | 'recovering' | 'critical' | 'dead';
export type EcosystemKind = 'marine_coral' | 'mangrove' | 'terrestrial';
export type AllocationType = 'b2c_pool' | 'b2b_dedicated' | 'mixed';
export type NewsCategory = ProjectCategory;

export const PROJECT_STATUSES: { value: ProjectStatus; label: string }[] = [
  { value: 'draft', label: 'Draft (hidden from the app)' },
  { value: 'open_for_donation', label: 'Open for donation' },
  { value: 'fully_funded', label: 'Fully funded' },
  { value: 'planting', label: 'Planting' },
  { value: 'monitoring', label: 'Monitoring' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const CATEGORIES: { value: ProjectCategory; label: string }[] = [
  { value: 'coral', label: 'Coral' },
  { value: 'mangrove', label: 'Mangrove' },
  { value: 'tree', label: 'Tree' },
];

export const HEALTH_STATUSES: { value: HealthStatus; label: string }[] = [
  { value: 'healthy', label: 'Healthy' },
  { value: 'recovering', label: 'Recovering' },
  { value: 'stressed', label: 'Stressed' },
  { value: 'bleaching', label: 'Bleaching' },
  { value: 'diseased', label: 'Diseased' },
  { value: 'critical', label: 'Critical' },
  { value: 'dead', label: 'Dead' },
];

export const ECOSYSTEMS: { value: EcosystemKind; label: string }[] = [
  { value: 'marine_coral', label: 'Coral reef' },
  { value: 'mangrove', label: 'Mangrove' },
  { value: 'terrestrial', label: 'Land (trees)' },
];

export const ALLOCATIONS: { value: AllocationType; label: string }[] = [
  { value: 'b2c_pool', label: 'Public donors' },
  { value: 'b2b_dedicated', label: 'Dedicated to a company' },
  { value: 'mixed', label: 'Mixed' },
];

export const CURRENCIES = ['USD', 'IDR'] as const;

export function labelOf<T extends string>(list: { value: T; label: string }[], value: string): string {
  return list.find((x) => x.value === value)?.label || value;
}

/** projectResponse in internal/conservation/handler.go */
export interface Project {
  id: string;
  title: string;
  description: string;
  objectives: string;
  category: ProjectCategory;
  species_or_type_name: string;
  status: ProjectStatus;
  physical_health_status: HealthStatus;
  location_name: string;
  latitude: number;
  longitude: number;
  contributors_count: number;
  currency_code: string;
  price_per_unit_money: string;
  price_per_unit_points: number;
  target_amount: string;
  target_units: number;
  funded_units_count: number;
  planted_units_count: number;
  surviving_units_count: number;
  donation_start_date: string;
  donation_end_date: string;
  estimated_planting_date: string;
  image_url: string;
  is_urgent: boolean;
  created_at: string;
}

export interface ProjectPage {
  items: Project[];
  next_cursor: string | null;
}

/** createProjectRequest */
export interface CreateProjectInput {
  zone_id: string;
  title: string;
  description: string;
  objectives: string;
  category: ProjectCategory;
  species_or_type_name: string;
  image_url: string;
  unit_name: string;
  currency_code: string;
  price_per_unit_money: string;
  price_per_unit_points: number;
  target_units: number;
  target_amount: string;
  replant_reserve_pct: string;
  donation_start_date?: string;
  donation_end_date?: string;
  estimated_planting_date?: string;
}

/** updateProjectRequest: the backend overwrites every one of these, so send them all. */
export interface UpdateProjectInput {
  title: string;
  description: string;
  objectives: string;
  status: ProjectStatus;
  physical_health_status: HealthStatus;
  price_per_unit_money: string;
  price_per_unit_points: number;
  // Not read by the current backend; sent so a future backend can pick it up.
  image_url?: string;
}

/** store.ConservationProjects as returned by POST/PUT */
export interface StoredProject {
  id: string;
  zone_id: string;
  title: string;
  status: ProjectStatus;
  image_url: string;
  [key: string]: unknown;
}

/** store.ConservationZones. Numeric columns come back as JSON numbers (or null). */
export interface Zone {
  id: string;
  name: string;
  region: string;
  province: string;
  ecosystem_type: EcosystemKind;
  allocation_type: AllocationType;
  latitude: number | string | null;
  longitude: number | string | null;
  min_depth_meters: number | string | null;
  max_depth_meters: number | string | null;
  created_at?: string;
}

export interface ZoneInput {
  name: string;
  region: string;
  province: string;
  ecosystem_type: EcosystemKind;
  allocation_type: AllocationType;
  latitude: string;
  longitude: string;
  min_depth_meters?: string;
  max_depth_meters?: string;
}

export interface SpiderFrame {
  id: string;
  frame_code: string;
  max_capacity_fragments: number;
  fragments_planted: number;
  is_active: boolean;
}

/** newsItem in handleListNews */
export interface NewsArticle {
  id: string;
  title: string;
  category: NewsCategory;
  summary: string;
  content: string;
  thumbnail_url: string;
  is_featured: boolean;
  published_at: string;
}

export interface NewsInput {
  title: string;
  category: NewsCategory;
  summary: string;
  content: string;
  thumbnail_url: string;
  is_featured: boolean;
}

export type UploadPurpose = 'content_asset' | 'field_evidence';

export interface PresignRequest {
  file_name: string;
  content_type: string;
  size_bytes: number;
  purpose: UploadPurpose;
}

export interface PresignResult {
  upload_url: string;
  object_key: string;
  expires_in_seconds: number;
  method: string;
  headers: Record<string, string>;
  max_size_bytes: number;
  public_url?: string;
}

/** recordMediaRequest in internal/fieldops/handler.go */
export interface MediaEvidenceInput {
  project_id: string;
  // Exactly one of these: coral_fragment_id for coral fragments, donation_id for mangrove/tree units.
  coral_fragment_id?: string;
  donation_id?: string;
  milestone_month: 1 | 3 | 6;
  milestone_title: string;
  media_url: string;
  latitude?: number;
  longitude?: number;
  depth_meters?: number;
  captured_at: string;
  notes?: string;
}

/** A project's adopted unit, normalized from GET /admin/conservation/projects/{id}/fragments */
export type UnitKind = 'coral_fragment' | 'donation';

export interface AdoptedUnit {
  id: string;
  kind: UnitKind;
  label: string;
  quantity: number;
  owner: string;
  ecosystem: string;
  status: string;
  plantedAt: string | null;
  completedMonths: number[];
}

export type SubmissionStatus = 'pending' | 'processing' | 'verified' | 'rejected' | 'needs_review';

/** adminSubmissionItem in internal/gamification/handler.go */
export interface MissionSubmission {
  id: string;
  user_id: string;
  user_email: string;
  user_full_name: string;
  mission_id: string;
  mission_title: string;
  pet_id: string | null;
  proof_image_url: string;
  status: SubmissionStatus;
  points_reward: number;
  xp_reward: number;
  awarded_points: number;
  awarded_xp: number;
  cv_confidence_score: number | null;
  cv_model_version: string | null;
  rejection_reason: string | null;
  submitted_at: string;
  verified_at: string | null;
}

export interface ReviewResult {
  submission_id: string;
  status: string;
  awarded_points: number;
  awarded_xp: number;
}

export interface MfaSetup {
  secret: string;
  qr_code_uri: string;
  account: string;
}

export type IncidentHealthStatus =
  | 'healthy'
  | 'stressed'
  | 'bleaching'
  | 'diseased'
  | 'recovering'
  | 'critical'
  | 'dead';

export interface ProjectIncident {
  id: string;
  project_id: string;
  spider_frame_id?: string | null;
  reported_by_admin_id?: string | null;
  reported_by_operator_id?: string | null;
  incident_status: IncidentHealthStatus;
  title: string;
  description: string;
  affected_units_count: number;
  occurred_at: string;
  resolved_at: string | null;
  created_at: string;
}

export interface ReportIncidentInput {
  project_id: string;
  incident_status: IncidentHealthStatus;
  title: string;
  description: string;
  affected_units_count?: number;
  spider_frame_id?: string;
}

export interface AuditLogEntry {
  id: string;
  admin_id?: string | null;
  user_id?: string | null;
  operator_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  old_values?: unknown;
  new_values?: unknown;
  ip_address?: string | null;
  created_at: string;
}
