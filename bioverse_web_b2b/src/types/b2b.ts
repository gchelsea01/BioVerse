export type B2BPageId =
  | 'dashboard'
  | 'visual-proof'
  | 'esg-reports'
  | 'brand-assets'
  | 'contracts'
  | 'mission-review'
  | 'settings';

export interface AdminMissionSubmissionItem {
  id: string;
  missionId: string;
  missionTitle: string;
  userName: string;
  userEmail: string;
  photoUrl: string;
  status: 'needs_review' | 'pending' | 'verified' | 'rejected';
  submittedAt: string;
  pointsReward: number;
  xpReward: number;
  cvNote: string;
  rejectionReason?: string | null;
}

export interface BiodiversityMetric {
  id: string;
  indicator: string;
  baseline: string;
  currentQ3: string;
  target: string;
  variance: string;
  status: 'Compliant' | 'Pending' | 'Warning';
}

export interface SubseaPhotoEvidence {
  id: string;
  stageLabel: string;
  monthTag: 'Month 1' | 'Month 3' | 'Month 6' | 'Day 0';
  title: string;
  subtitle: string;
  date: string;
  depth: string;
  gps: string;
  verifiedLabel: string;
  imageUrl: string;
  exif: {
    camera: string;
    resolution: string;
    iso: string;
    shutter: string;
    aperture: string;
    latitude: string;
    longitude: string;
    depthMeters: string;
    waterTemp: string;
    diverPic: string;
    sha256: string;
    capturedAt: string;
  };
}

export interface SpiderFramePin {
  id: string;
  code: string;
  x: number;
  y: number;
  depth: string;
  gps: string;
  fragments: number;
  survivalRate: string;
  status: 'Active' | 'Monitoring';
}

export interface EsgReportFiling {
  id: string;
  title: string;
  period: string;
  generatedDate: string;
  auditorStatus: 'Audited' | 'Submitted to OJK' | 'Approved' | 'Draft';
  pdfUrl?: string | null;
  csvUrl?: string | null;
}

export interface CorporateOfficer {
  id: string;
  initials: string;
  name: string;
  email: string;
  role: 'Corporate Admin' | 'CSR Analyst' | 'External Auditor';
  permission: 'Full Sign-Off' | 'Draft & View' | 'Read-Only';
}

export interface CorporateSettingsState {
  legalName: string;
  shortName: string;
  ojkTicker: string;
  esgPic: string;
  workEmail: string;
  contactPhone: string;
  logoDataUrl: string | null;
  complianceFramework: string;
  biodiversityStandard: string;
  reportingFrequency: string;
  exportFormat: string;
  auditorDirectAccess: boolean;
  laserInscription: string;
  targetReefZone: string;
  assignedSpiderFrame: string;
  publicTransparencyFeed: boolean;
  monthlyBiofoulingCert: boolean;
}

export interface B2BPortalState {
  isLiveApi: boolean;
  userEmail: string | null;
  period: string;
  fragmentsPlanted: number;
  annualGoal: number;
  survivalRate: number;
  sroiRatio: string;
  auditReadiness: number;
  biodiversityMetrics: BiodiversityMetric[];
  photos: SubseaPhotoEvidence[];
  spiderFrames: SpiderFramePin[];
  reports: EsgReportFiling[];
  officers: CorporateOfficer[];
  settings: CorporateSettingsState;
}
