import { describe, expect, it } from 'vitest';
import { DEMO_DASHBOARD, DEMO_REPORTS } from '../demoData';
import { buildDemoMetricsCSV, demoSampleFor } from '../demoDownloads';

describe('demo downloads', () => {
  it('picks the matching sample report for each demo report', () => {
    const q2 = DEMO_REPORTS.find((r) => r.fiscal_quarter === 2)!;
    const q3 = DEMO_REPORTS.find((r) => r.fiscal_quarter === 3)!;
    expect(demoSampleFor(q2.id)).toBe('q2-2026');
    expect(demoSampleFor(q3.id)).toBe('q3-2026');
    expect(demoSampleFor('demo-123')).toBe('q3-2026');
  });

  it('builds a real CSV dataset with one row per indicator', () => {
    const csv = buildDemoMetricsCSV(DEMO_DASHBOARD);
    const lines = csv.replace('\uFEFF', '').trim().split('\r\n');
    expect(lines[0]).toBe('Company,Fiscal Year,Fiscal Quarter,Indicator,Unit,Baseline,Current,Target,Variance (%),Compliance Status');
    expect(lines).toHaveLength(DEMO_DASHBOARD.biodiversity_metrics.length + 1);
    expect(lines[2]).toContain('"1,180 g/100m²"');
  });
});
