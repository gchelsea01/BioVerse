export type PortalTab = 'dashboard' | 'visual-proof' | 'esg-reports' | 'contracts' | 'brand-assets' | 'settings';

export interface BiodiversityMetric {
  id: string;
  fiscal_year: number;
  fiscal_quarter: number;
  indicator_name: string;
  unit: string;
  baseline_value: string;
  current_value: string;
  target_value: string;
  variance_percentage: string;
  status: string;
}

export interface MediaEvidence {
  id: string;
  spider_frame_id?: string;
  frame_code?: string;
  milestone_month: number;
  milestone_title: string;
  subtitle_metrics: string;
  media_url: string;
  raw_archive_url?: string;
  gps_latitude: string;
  gps_longitude: string;
  depth_meters: string;
  is_verified_healthy: boolean;
  exif_metadata?: Record<string, unknown>;
  captured_at: string;
}

export interface BrandAssetSummary {
  plaque_inscription_text: string;
  frame_code: string;
  zone_name: string;
  depth_meters: string;
  gps_verified: boolean;
}

export interface CorporateDashboard {
  company_id: string;
  legal_name: string;
  idx_ojk_ticker?: string;
  mandatory_framework: string;
  biodiversity_standard: string;
  reporting_frequency: string;
  annual_fragment_target: number;
  total_coral_fragments_planted: number;
  total_sponsored_quota: number;
  used_sponsored_quota: number;
  remaining_quota: number;
  pojk51_readiness_pct: number;
  baseline_survival_rate: number;
  target_survival_benchmark: number;
  sroi_ratio: number;
  target_sroi_ratio: number;
  visual_transparency_feed: MediaEvidence[];
  brand_asset_summary?: BrandAssetSummary;
  biodiversity_metrics: BiodiversityMetric[];
}

export interface SpiderFrame {
  id: string;
  frame_code: string;
  zone_id: string;
  zone_name: string;
  depth_meters: string;
  latitude: string;
  longitude: string;
  max_capacity_fragments: number;
  fragments_planted: number;
  physical_health_status: string;
  is_active: boolean;
}

export interface TelemetrySnapshot {
  id: string;
  zone_id: string;
  zone_name?: string;
  water_temperature_celsius: string;
  temperature_status: string;
  salinity_psu: string;
  visibility_meters: string;
  camera_station_code: string;
  recorded_at: string;
}

export interface VisualProof {
  company_id: string;
  active_frames_count: number;
  frames: SpiderFrame[];
  oceanographic_telemetry?: TelemetrySnapshot;
  photographic_evidence: MediaEvidence[];
  metadata_transparency: {
    hash_verified: string;
    full_sha256: string;
    last_audit_label: string;
    evidence_count: number;
  };
}

export interface EsgReport {
  id: string;
  company_id: string;
  title: string;
  fiscal_year: number;
  fiscal_quarter: number;
  reporting_period_label: string;
  pojk51_readiness_pct: string;
  assurance_grade: string;
  auditor_status: string;
  chapter_pdf_url?: string | null;
  raw_dataset_csv_url?: string | null;
  created_at: string;
}

export interface PRAsset {
  id: string;
  asset_category: string;
  title: string;
  file_format: string;
  file_url: string;
  created_at: string;
}

export interface ServiceRequest {
  id: string;
  spider_frame_id: string;
  frame_code?: string;
  request_type: string;
  status: string;
  scheduled_date?: string | null;
  completed_at?: string | null;
  result_media_url?: string | null;
  created_at: string;
}

export interface BrandAssetsPortal {
  company_id: string;
  legal_name: string;
  vector_logo_url?: string;
  plaque_inscription_text: string;
  frames: SpiderFrame[];
  pr_assets: PRAsset[];
  service_requests: ServiceRequest[];
}

export interface CompanySettings {
  company_id: string;
  legal_name: string;
  idx_ojk_ticker: string;
  mandatory_framework: string;
  biodiversity_standard: string;
  reporting_frequency: string;
  export_format: string;
  external_auditor_direct_access: boolean;
  annual_fragment_target: number;
  default_plaque_inscription_text: string;
  public_transparency_feed_enabled: boolean;
  send_monthly_cleaning_cert: boolean;
  baseline_survival_benchmark: number;
  target_sroi_ratio: number;
}

export interface SettingsResponse {
  settings: CompanySettings;
  my_role: string;
  permission: 'view_only' | 'edit' | 'sign_off' | 'admin';
}

export interface CompanyMember {
  id: string;
  company_id: string;
  invited_email: string;
  full_name: string;
  role: string;
  permission: string;
  is_accepted: boolean;
}

export interface B2BPackage {
  id: string;
  sku_code: string;
  name: string;
  package_type: string;
  currency_code: string;
  price_amount: string;
  spider_frames_count: number;
  coral_fragments_count: number;
  tree_seedlings_count: number;
  includes_plaque: boolean;
}

export interface B2BContract {
  id: string;
  company_id: string;
  package_id: string;
  package_name: string;
  status: string;
  currency_code: string;
  contract_value: string;
  start_date: string;
  end_date: string;
  auto_renew: boolean;
  created_at: string;
}

export interface B2BInvoice {
  id: string;
  invoice_number: string;
  company_id: string;
  contract_id: string;
  sponsored_frames_count: number;
  sponsored_fragments_count: number;
  currency_code: string;
  total_amount: string;
  payment_method: string;
  status: string;
  invoice_pdf_url?: string | null;
  due_date: string;
  paid_at?: string | null;
  created_at: string;
}
