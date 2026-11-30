import type { B2BPortalState } from '../types/b2b';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadBiodiversityCsv(state: B2BPortalState) {
  const header = [
    'Company',
    'OJK_Ticker',
    'Period',
    'Biodiversity_Indicator',
    'Baseline',
    'Current_Q3',
    'Target',
    'Variance',
    'Status',
  ].join(',');

  const rows = state.biodiversityMetrics.map((m) =>
    [
      `"${state.settings.legalName}"`,
      state.settings.ojkTicker,
      `"${state.period}"`,
      `"${m.indicator}"`,
      `"${m.baseline}"`,
      `"${m.currentQ3}"`,
      `"${m.target}"`,
      `"${m.variance}"`,
      m.status,
    ].join(',')
  );

  triggerDownload(
    `BioVerse_POJK51_Biodiversity_${state.settings.ojkTicker}_2026Q3.csv`,
    [header, ...rows].join('\n'),
    'text/csv;charset=utf-8;'
  );
}

export function downloadPojk51Report(state: B2BPortalState, title?: string) {
  const reportTitle =
    title || `POJK 51 / GRI 304 Marine ESG Report — ${state.settings.legalName}`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${reportTitle}</title>
<style>
  body { font-family: Inter, Arial, sans-serif; color: #02364A; padding: 40px; max-width: 860px; margin: auto; }
  h1 { color: #02364A; border-bottom: 3px solid #2CACAD; padding-bottom: 12px; }
  .meta { background: #D9F5F0; padding: 16px; border-radius: 10px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; margin-top: 16px; }
  th, td { border: 1px solid #DCECE9; padding: 10px 12px; text-align: left; }
  th { background: #D9F5F0; font-size: 12px; text-transform: uppercase; }
</style>
</head>
<body>
  <h1>${reportTitle}</h1>
  <div class="meta">
    <strong>Legal Entity:</strong> ${state.settings.legalName} (${state.settings.ojkTicker})<br/>
    <strong>Compliance Framework:</strong> ${state.settings.complianceFramework}<br/>
    <strong>Biodiversity Standard:</strong> ${state.settings.biodiversityStandard}<br/>
    <strong>Reporting Period:</strong> ${state.period}<br/>
    <strong>Audit Readiness:</strong> ${state.auditReadiness.toFixed(1)}% (Verified by Pokmaswas & PwC)
  </div>
  <h2>Executive KPI Summary</h2>
  <ul>
    <li><strong>Total Coral Fragments Planted:</strong> ${state.fragmentsPlanted.toLocaleString()} (Goal: ${state.annualGoal.toLocaleString()})</li>
    <li><strong>Baseline Survival Rate:</strong> ${state.survivalRate.toFixed(2)}%</li>
    <li><strong>Social Return on Investment (SROI):</strong> ${state.sroiRatio}</li>
    <li><strong>Subsea Plaque Inscription:</strong> ${state.settings.laserInscription}</li>
  </ul>
  <h2>Live Marine Biodiversity Metrics (POJK 51 & GRI 304)</h2>
  <table>
    <thead><tr><th>Indicator</th><th>Baseline</th><th>Current Q3</th><th>Target</th><th>Variance</th><th>Status</th></tr></thead>
    <tbody>
      ${state.biodiversityMetrics
        .map(
          (m) =>
            `<tr><td>${m.indicator}</td><td>${m.baseline}</td><td>${m.currentQ3}</td><td>${m.target}</td><td>${m.variance}</td><td>${m.status}</td></tr>`
        )
        .join('')}
    </tbody>
  </table>
</body>
</html>`;

  triggerDownload(
    `${reportTitle.replace(/[^a-z0-9]+/gi, '_')}.html`,
    html,
    'text/html;charset=utf-8;'
  );
}

export function downloadExifManifest(state: B2BPortalState) {
  const manifest = {
    company: state.settings.legalName,
    ojk_ticker: state.settings.ojkTicker,
    zone: state.settings.targetReefZone,
    spider_frame: state.settings.assignedSpiderFrame,
    exported_at: new Date().toISOString(),
    verified_by: 'Pokmaswas & PwC Independent Assurance',
    photographic_evidence: state.photos.map((p) => ({
      id: p.id,
      title: p.title,
      date: p.date,
      depth: p.depth,
      gps: p.gps,
      exif: p.exif,
    })),
  };

  triggerDownload(
    `BioVerse_4K_EXIF_Audit_Annex_${state.settings.ojkTicker}.json`,
    JSON.stringify(manifest, null, 2),
    'application/json;charset=utf-8;'
  );
}

export function downloadPrMediaRelease(state: B2BPortalState) {
  const doc = `PRESS RELEASE — FOR IMMEDIATE PUBLICATION
========================================================================
${state.settings.legalName.toUpperCase()} (${state.settings.ojkTicker}) ACHIEVES ${state.survivalRate.toFixed(2)}% CORAL SURVIVAL RATE IN RIDGE-TO-REEF ESG PROGRAM

Location: ${state.settings.targetReefZone}
Reporting Period: ${state.period}

KEY HIGHLIGHTS:
- ${state.fragmentsPlanted.toLocaleString()} coral fragments planted (exceeding annual CSR goal of ${state.annualGoal.toLocaleString()})
- Verified Social Return on Investment (SROI): ${state.sroiRatio}
- POJK No. 51/POJK.03/2017 & GRI 304 Audit Readiness: ${state.auditReadiness.toFixed(1)}%
- Subsea Plaque Deployment: ${state.settings.assignedSpiderFrame} — "${state.settings.laserInscription}"

MEDIA CONTACT:
${state.settings.esgPic}
${state.settings.workEmail} | ${state.settings.contactPhone}
`;

  triggerDownload(
    `CSR_Media_Release_${state.settings.ojkTicker}_2026.txt`,
    doc,
    'text/plain;charset=utf-8;'
  );
}
