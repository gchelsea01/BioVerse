// Client-side checks that mirror the backend handlers and the database
// columns (db/migrations/00006_conservation.sql, 00010, 00012). The backend
// stays the source of truth; these only catch mistakes before saving.

export type FieldErrors = Record<string, string>;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isUuid(v: string): boolean {
  return UUID_RE.test(v.trim());
}

function decimals(v: string): number {
  const i = v.indexOf('.');
  return i === -1 ? 0 : v.length - i - 1;
}

function parseNumber(v: string): number | null {
  const t = v.trim();
  if (!t || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

function isValidDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

function maxLen(errors: FieldErrors, field: string, value: string, max: number) {
  if (value.trim().length > max) errors[field] = `Keep this under ${max} characters (now ${value.trim().length}).`;
}

export interface ProjectFormValues {
  zone_id: string;
  title: string;
  description: string;
  objectives: string;
  category: string;
  species_or_type_name: string;
  image_url: string;
  unit_name: string;
  currency_code: string;
  price_per_unit_money: string;
  price_per_unit_points: string;
  target_units: string;
  target_amount: string;
  replant_reserve_pct: string;
  donation_start_date: string;
  donation_end_date: string;
  estimated_planting_date: string;
  status: string;
  physical_health_status: string;
}

export const PROJECT_STATUS_VALUES = [
  'draft',
  'open_for_donation',
  'fully_funded',
  'planting',
  'monitoring',
  'completed',
  'cancelled',
];
const CATEGORY_VALUES = ['coral', 'mangrove', 'tree'];
const HEALTH_VALUES = ['healthy', 'stressed', 'bleaching', 'diseased', 'recovering', 'critical', 'dead'];

function checkMoney(errors: FieldErrors, field: string, value: string, opts: { min0?: boolean; wholeOnly?: boolean }) {
  const n = parseNumber(value);
  if (n === null) {
    errors[field] = 'Enter a number, like 25 or 12.50.';
    return;
  }
  if (opts.min0 ? n < 0 : n <= 0) {
    errors[field] = opts.min0 ? "This can't be negative." : 'This must be more than 0.';
    return;
  }
  if (decimals(value.trim()) > 2) {
    errors[field] = 'Use at most 2 decimal places.';
    return;
  }
  if (opts.wholeOnly && decimals(value.trim()) > 0 && n !== Math.trunc(n)) {
    errors[field] = 'Rupiah amounts must be whole numbers.';
    return;
  }
  if (n >= 1e16) errors[field] = 'This amount is too large.';
}

function checkInt(errors: FieldErrors, field: string, value: string, min: number, max = 2147483647) {
  const t = value.trim();
  if (!/^\d+$/.test(t)) {
    errors[field] = 'Enter a whole number.';
    return;
  }
  const n = Number(t);
  if (n < min) errors[field] = min === 1 ? 'This must be at least 1.' : `This must be at least ${min}.`;
  else if (n > max) errors[field] = 'This number is too large.';
}

export function validateProjectForm(v: ProjectFormValues, mode: 'create' | 'edit'): FieldErrors {
  const e: FieldErrors = {};

  if (!v.title.trim()) e.title = 'Add a title donors will recognise.';
  else maxLen(e, 'title', v.title, 150);
  if (!v.description.trim()) e.description = 'Add a description. Donors read it before they give.';
  if (!PROJECT_STATUS_VALUES.includes(v.status)) e.status = 'Choose a status.';

  const wholeOnly = v.currency_code === 'IDR';
  checkMoney(e, 'price_per_unit_money', v.price_per_unit_money, { wholeOnly });
  if (v.price_per_unit_points.trim() === '') e.price_per_unit_points = 'Enter 0 if units cannot be paid with points.';
  else checkInt(e, 'price_per_unit_points', v.price_per_unit_points, 0, Number.MAX_SAFE_INTEGER);

  if (mode === 'edit') {
    if (!HEALTH_VALUES.includes(v.physical_health_status)) e.physical_health_status = 'Choose a health status.';
    return e;
  }

  if (!v.zone_id) e.zone_id = 'Choose the zone where the planting happens.';
  if (!CATEGORY_VALUES.includes(v.category)) e.category = 'Choose an ecosystem.';
  if (!v.species_or_type_name.trim()) e.species_or_type_name = 'Add the species or planting type, like Acropora.';
  else maxLen(e, 'species_or_type_name', v.species_or_type_name, 100);
  if (!v.unit_name.trim()) e.unit_name = 'Name one unit, like fragment, seedling or tree.';
  else maxLen(e, 'unit_name', v.unit_name, 50);
  if (!['USD', 'IDR'].includes(v.currency_code)) e.currency_code = 'Choose USD or IDR.';
  checkInt(e, 'target_units', v.target_units, 1);
  checkMoney(e, 'target_amount', v.target_amount, { min0: true, wholeOnly });

  if (v.replant_reserve_pct.trim() !== '') {
    const p = parseNumber(v.replant_reserve_pct);
    if (p === null || p < 0 || p > 100) e.replant_reserve_pct = 'Enter a percentage between 0 and 100.';
    else if (decimals(v.replant_reserve_pct.trim()) > 2) e.replant_reserve_pct = 'Use at most 2 decimal places.';
  }

  for (const f of ['donation_start_date', 'donation_end_date', 'estimated_planting_date'] as const) {
    if (v[f] && !isValidDate(v[f])) e[f] = 'Use a real date.';
  }
  if (!e.donation_start_date && !e.donation_end_date && v.donation_start_date && v.donation_end_date) {
    if (v.donation_end_date <= v.donation_start_date) e.donation_end_date = 'The end date must be after the start date.';
  }
  if (!e.estimated_planting_date && v.estimated_planting_date && v.donation_start_date) {
    if (v.estimated_planting_date < v.donation_start_date) {
      e.estimated_planting_date = "Planting can't be before donations start.";
    }
  }

  if (!v.image_url.trim() && v.status !== 'draft') {
    e.image_url = 'Upload a cover image. It is the first thing donors see. Drafts can be saved without one.';
  }
  return e;
}

export interface ZoneFormValues {
  name: string;
  region: string;
  province: string;
  ecosystem_type: string;
  allocation_type: string;
  latitude: string;
  longitude: string;
  min_depth_meters: string;
  max_depth_meters: string;
}

export function validateZoneForm(v: ZoneFormValues): FieldErrors {
  const e: FieldErrors = {};
  for (const f of ['name', 'region', 'province'] as const) {
    if (!v[f].trim()) e[f] = 'This is required.';
    else maxLen(e, f, v[f], 100);
  }
  if (!['marine_coral', 'mangrove', 'terrestrial'].includes(v.ecosystem_type)) e.ecosystem_type = 'Choose an ecosystem.';
  if (!['b2c_pool', 'b2b_dedicated', 'mixed'].includes(v.allocation_type)) e.allocation_type = 'Choose who the zone is for.';

  const coord = (field: 'latitude' | 'longitude', limit: number) => {
    const n = parseNumber(v[field]);
    if (n === null) e[field] = 'Enter a number in decimal degrees, like -8.1234567.';
    else if (Math.abs(n) > limit) e[field] = `Must be between -${limit} and ${limit}.`;
    else if (decimals(v[field].trim()) > 7) e[field] = 'Use at most 7 decimal places.';
  };
  coord('latitude', 90);
  coord('longitude', 180);

  const depth = (field: 'min_depth_meters' | 'max_depth_meters') => {
    if (!v[field].trim()) return null;
    const n = parseNumber(v[field]);
    if (n === null || n < 0) e[field] = 'Enter a depth in metres (0 or more).';
    else if (n >= 10000) e[field] = 'This depth is too large.';
    else if (decimals(v[field].trim()) > 2) e[field] = 'Use at most 2 decimal places.';
    return n;
  };
  const min = depth('min_depth_meters');
  const max = depth('max_depth_meters');
  if (min !== null && max !== null && !e.min_depth_meters && !e.max_depth_meters && min > max) {
    e.max_depth_meters = 'Max depth must be deeper than min depth.';
  }
  return e;
}

export interface NewsFormValues {
  title: string;
  category: string;
  summary: string;
  content: string;
  thumbnail_url: string;
  is_featured: boolean;
}

export function validateNewsForm(v: NewsFormValues): FieldErrors {
  const e: FieldErrors = {};
  if (!v.title.trim()) e.title = 'Add a title.';
  else maxLen(e, 'title', v.title, 200);
  if (!v.summary.trim()) e.summary = 'Add a short summary for the news list.';
  if (!CATEGORY_VALUES.includes(v.category)) e.category = 'Choose a category.';
  return e;
}

export interface EvidenceFormValues {
  project_id: string;
  unit_id: string;
  milestone_month: string;
  milestone_title: string;
  notes: string;
  media_url: string;
  captured_at: string; // datetime-local value
  latitude: string;
  longitude: string;
  depth_meters: string;
}

export function validateEvidenceForm(v: EvidenceFormValues, now: Date = new Date()): FieldErrors {
  const e: FieldErrors = {};
  if (!v.project_id) e.project_id = 'Choose a project.';
  if (!v.unit_id.trim()) e.unit_id = 'Choose the adopted unit this photo is for.';
  else if (!isUuid(v.unit_id)) e.unit_id = 'Unit IDs look like 0193297a-96e0-7988-9271-e0e649ce4501.';
  if (!['1', '3', '6'].includes(v.milestone_month)) e.milestone_month = 'Choose month 1, 3 or 6.';
  if (!v.milestone_title.trim()) e.milestone_title = 'Add a title donors will see above the photo.';
  else maxLen(e, 'milestone_title', v.milestone_title, 100);
  maxLen(e, 'notes', v.notes, 150);
  if (!v.media_url.trim()) e.media_url = 'Upload the field photo.';
  if (!v.captured_at) e.captured_at = 'When was the photo taken?';
  else {
    const t = new Date(v.captured_at);
    if (Number.isNaN(t.getTime())) e.captured_at = 'Use a real date and time.';
    else if (t.getTime() > now.getTime() + 5 * 60 * 1000) e.captured_at = "The photo date can't be in the future.";
  }
  const lat = v.latitude.trim();
  const lng = v.longitude.trim();
  if (lat || lng) {
    if (!lat || !lng) {
      e[lat ? 'longitude' : 'latitude'] = 'Fill in both latitude and longitude, or leave both empty.';
    } else {
      const la = parseNumber(lat);
      const lo = parseNumber(lng);
      if (la === null || Math.abs(la) > 90) e.latitude = 'Latitude must be between -90 and 90.';
      if (lo === null || Math.abs(lo) > 180) e.longitude = 'Longitude must be between -180 and 180.';
    }
  }
  if (v.depth_meters.trim()) {
    const d = parseNumber(v.depth_meters);
    if (d === null || d < 0 || d >= 10000) e.depth_meters = 'Enter a depth in metres (0 or more).';
  }
  return e;
}

/** Is the "Urgent" badge shown in the app? Same rule as listProjects in the backend. */
export function isUrgentByRule(endDate: string, fundedUnits: number, targetUnits: number, now: Date = new Date()): boolean {
  if (endDate && isValidDate(endDate)) {
    const days = (new Date(`${endDate}T00:00:00Z`).getTime() - now.getTime()) / 86400000;
    if (days <= 30 && days >= 0) return true;
  }
  return targetUnits > 0 && fundedUnits / targetUnits >= 0.8;
}
