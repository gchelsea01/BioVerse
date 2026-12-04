import {
  isUrgentByRule,
  validateEvidenceForm,
  validateProjectForm,
  validateZoneForm,
  type EvidenceFormValues,
  type ProjectFormValues,
} from '../validation';

const validProject: ProjectFormValues = {
  zone_id: '0193297a-96e0-7988-9271-e0e649ce4101',
  title: 'Pemuteran reef restoration',
  description: 'Help us replant coral on the damaged reef.',
  objectives: '',
  category: 'coral',
  species_or_type_name: 'Acropora',
  image_url: 'http://127.0.0.1:9000/bioverse-media/content_assets/a.png',
  unit_name: 'fragment',
  currency_code: 'IDR',
  price_per_unit_money: '150000',
  price_per_unit_points: '0',
  target_units: '200',
  target_amount: '30000000',
  replant_reserve_pct: '30',
  donation_start_date: '2026-12-01',
  donation_end_date: '2027-03-01',
  estimated_planting_date: '2027-04-01',
  status: 'open_for_donation',
  physical_health_status: 'healthy',
};

describe('project form validation', () => {
  it('accepts a complete project', () => {
    expect(validateProjectForm(validProject, 'create')).toEqual({});
  });

  it('requires title, zone, description, species and a price', () => {
    const e = validateProjectForm(
      { ...validProject, title: ' ', zone_id: '', description: '', species_or_type_name: '', price_per_unit_money: '' },
      'create',
    );
    expect(Object.keys(e).sort()).toEqual(
      ['description', 'price_per_unit_money', 'species_or_type_name', 'title', 'zone_id'].sort(),
    );
  });

  it('mirrors column limits and number rules', () => {
    const e = validateProjectForm(
      {
        ...validProject,
        title: 'x'.repeat(151),
        unit_name: 'u'.repeat(51),
        currency_code: 'USD',
        price_per_unit_money: '12.345',
        target_units: '2.5',
        price_per_unit_points: '-1',
        replant_reserve_pct: '120',
      },
      'create',
    );
    expect(e.title).toMatch(/150/);
    expect(e.unit_name).toMatch(/50/);
    expect(e.price_per_unit_money).toMatch(/2 decimal/);
    expect(e.target_units).toMatch(/whole number/);
    expect(e.price_per_unit_points).toMatch(/whole number/);
    expect(e.replant_reserve_pct).toMatch(/0 and 100/);
  });

  it('rejects zero prices and fractional rupiah', () => {
    expect(validateProjectForm({ ...validProject, price_per_unit_money: '0' }, 'create').price_per_unit_money).toMatch(/more than 0/);
    expect(validateProjectForm({ ...validProject, price_per_unit_money: '1500.5' }, 'create').price_per_unit_money).toMatch(
      /whole numbers/,
    );
    expect(validateProjectForm({ ...validProject, currency_code: 'USD', price_per_unit_money: '12.50', target_amount: '2500' }, 'create')).toEqual({});
  });

  it('checks the date order', () => {
    const e = validateProjectForm(
      { ...validProject, donation_end_date: '2026-11-01', estimated_planting_date: '2026-10-01' },
      'create',
    );
    expect(e.donation_end_date).toMatch(/after the start/);
    expect(e.estimated_planting_date).toMatch(/before donations start/);
    expect(validateProjectForm({ ...validProject, donation_end_date: '2027-02-30' }, 'create').donation_end_date).toMatch(/real date/);
  });

  it('needs an image unless the project is a draft', () => {
    expect(validateProjectForm({ ...validProject, image_url: '' }, 'create').image_url).toBeDefined();
    expect(validateProjectForm({ ...validProject, image_url: '', status: 'draft' }, 'create').image_url).toBeUndefined();
  });

  it('only checks editable fields when editing', () => {
    const e = validateProjectForm({ ...validProject, zone_id: '', target_units: '', physical_health_status: 'weird' }, 'edit');
    expect(e).toEqual({ physical_health_status: 'Choose a health status.' });
  });
});

describe('zone form validation', () => {
  const zone = {
    name: 'Pemuteran Bay',
    region: 'Buleleng',
    province: 'Bali',
    ecosystem_type: 'marine_coral',
    allocation_type: 'b2c_pool',
    latitude: '-8.1395',
    longitude: '114.6683',
    min_depth_meters: '3',
    max_depth_meters: '12',
  };
  it('accepts a valid zone and flags bad coordinates and depths', () => {
    expect(validateZoneForm(zone)).toEqual({});
    const e = validateZoneForm({ ...zone, latitude: '95', longitude: 'abc', min_depth_meters: '20', max_depth_meters: '5' });
    expect(e.latitude).toMatch(/-90 and 90/);
    expect(e.longitude).toMatch(/decimal degrees/);
    expect(e.max_depth_meters).toMatch(/deeper/);
  });
});

describe('field evidence validation', () => {
  const base: EvidenceFormValues = {
    project_id: 'p1',
    unit_id: '0193297a-96e0-7988-9271-e0e649ce4501',
    milestone_month: '3',
    milestone_title: 'Bulan 3: Pertumbuhan Cabang & Kalsifikasi',
    notes: '4.2 cm, new branches',
    media_url: 'http://x/field_evidence/a.jpg',
    captured_at: '2026-12-01T10:00',
    latitude: '',
    longitude: '',
    depth_meters: '',
  };
  const now = new Date('2026-12-04T00:00:00Z');

  it('accepts a complete report', () => {
    expect(validateEvidenceForm(base, now)).toEqual({});
  });

  it('enforces the 150 character notes column, month and unit id format', () => {
    const e = validateEvidenceForm({ ...base, notes: 'n'.repeat(151), milestone_month: '2', unit_id: 'abc' }, now);
    expect(e.notes).toMatch(/150/);
    expect(e.milestone_month).toBeDefined();
    expect(e.unit_id).toMatch(/look like/);
  });

  it('wants both GPS values or neither, and no future dates', () => {
    expect(validateEvidenceForm({ ...base, latitude: '-8.1' }, now).longitude).toMatch(/both/);
    expect(validateEvidenceForm({ ...base, captured_at: '2027-01-01T10:00' }, now).captured_at).toMatch(/future/);
  });
});

describe('urgent badge rule', () => {
  const now = new Date('2026-12-04T00:00:00Z');
  it('matches the backend: closing within 30 days or 80% funded', () => {
    expect(isUrgentByRule('2026-12-20', 0, 100, now)).toBe(true);
    expect(isUrgentByRule('2027-06-01', 80, 100, now)).toBe(true);
    expect(isUrgentByRule('2027-06-01', 10, 100, now)).toBe(false);
    expect(isUrgentByRule('2026-11-01', 0, 100, now)).toBe(false);
  });
});
