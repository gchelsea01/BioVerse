# BioVerse B2B Web Portal

Enterprise ESG Compliance & Marine Conservation Portal built from the BioVerse Hi-Fi Figma design (`DEPD.zip`).

## Pages Implemented
1. **B2B ESG Compliance Dashboard** — KPI cards (Fragments Planted, Survival Rate, SROI), Visual Transparency Feed (4K EXIF), Brand Sponsorship Asset preview, and POJK 51 / GRI 304 Live Marine Biodiversity Metrics table.
2. **Visual Proof & Subsea Telemetry** — Interactive Teluk Bangsring Zone B bathymetry deployment map (clickable Spider Frame pins), Oceanographic Telemetry panel, Diver Ad-Hoc Photo Pass request, month filters, and 4K RAW EXIF metadata viewer.
3. **ESG Reports & OJK POJK 51 Compliance Hub** — POJK 51 / GRI 304 / PwC assurance KPI cards, Audit-Ready Download Center (PDF/HTML report, CSV biodiversity dataset, EXIF archive), Historical Report Submissions table, and Generate New Audit Package action.
4. **Corporate Brand Assets & Subsea Plaque** — Interactive 3D Subsea Plaque Visualizer (synced live with Settings), Plaque Specifications & scheduled diver cleaning request, and Downloadable PR & CSR Media Kit.
5. **Corporate Account & ESG Settings** — Organization Profile + SVG logo upload, ESG Regulatory Framework selectors, External Auditor Direct Access toggle, Subsea Laser Inscription editor (45-char limit), and Authorized ESG Officers management with invite modal.

## API Integration
- Defaults to Demo Mode (`PT Samudera Maritim Tbk` / `SMAR.JK`).
- Click **Connect Live B2B API** in the sidebar to sign in against `https://api.ourprojects.my.id/v1` (`/v1/auth/login`, `/v1/b2b/dashboard`, `/v1/b2b/reports`).
- Override API base URL via `.env`: `VITE_API_BASE_URL=https://api.ourprojects.my.id/v1`.

## Local Development
```bash
cd bioverse_web_b2b
npm install
npm run dev
```

## Production Build
```bash
npm run build
```
