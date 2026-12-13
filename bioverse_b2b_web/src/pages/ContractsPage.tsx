import { Building2, CheckCircle2, CreditCard, FileCheck2, Package } from 'lucide-react';
import type { B2BContract, B2BInvoice, B2BPackage } from '../types';

interface Props {
  contracts: B2BContract[];
  invoices: B2BInvoice[];
  packages: B2BPackage[];
  onRequestPackageInfo: (pkg: B2BPackage) => void;
}

function formatMoney(currency: string, rawAmount: string | number): string {
  const numeric = Number(rawAmount);
  if (!Number.isFinite(numeric)) return `${currency} ${rawAmount}`;
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: currency || 'IDR',
      maximumFractionDigits: 0,
    }).format(numeric);
  } catch {
    return `${currency || 'IDR'} ${numeric.toLocaleString('id-ID')}`;
  }
}

export function ContractsPage({ contracts, invoices, packages, onRequestPackageInfo }: Props) {
  const activeContracts = contracts.filter((c) => c.status === 'active');
  const totalContractValue = contracts.reduce((acc, c) => acc + (Number(c.contract_value) || 0), 0);
  const paidInvoicesCount = invoices.filter((i) => i.status === 'paid').length;
  const totalSponsoredFrames = invoices.reduce((acc, i) => acc + (i.sponsored_frames_count || 0), 0);
  const primaryCurrency = contracts[0]?.currency_code || invoices[0]?.currency_code || 'IDR';

  return (
    <>
      <div className="kpi-grid">
        <div className="card-mint">
          <div className="kpi-top-row">
            <div className="kpi-label">Active Sponsorship Contracts</div>
            <span className="kpi-pill-badge">{activeContracts.length} Active</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">{formatMoney(primaryCurrency, totalContractValue)}</span>
          </div>
          <div className="kpi-foot" style={{ marginTop: 14 }}>
            <span>Total committed marine &amp; mangrove CSR value</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-top-row">
            <div className="kpi-label">Invoice Settlement Status</div>
            <span className="kpi-pill-badge">{paidInvoicesCount} / {invoices.length} Paid</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">{invoices.length > 0 ? 'Settled' : 'No Invoices'}</span>
          </div>
          <div className="kpi-foot" style={{ marginTop: 14 }}>
            <span>Virtual Account &amp; corporate bank transfer verified</span>
          </div>
        </div>

        <div className="card">
          <div className="kpi-top-row">
            <div className="kpi-label">Contracted Reef Allocation</div>
            <span className="kpi-pill-badge">SLM Telemetry Linked</span>
          </div>
          <div className="kpi-row">
            <span className="kpi-value">{totalSponsoredFrames} Spider Frames</span>
          </div>
          <div className="kpi-foot" style={{ marginTop: 14 }}>
            <span>Tracked across active quarterly POJK 51 audit bundles</span>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Active Sponsorship Agreements</h2>
            <div className="section-sub">Corporate CSR restoration agreements mapped to deployed spider frames and nursery sites</div>
          </div>
          <span className="badge-pill">
            <FileCheck2 size={13} />
            {contracts.length} Agreement{contracts.length === 1 ? '' : 's'}
          </span>
        </div>

        {contracts.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--slate-500)', padding: '12px 0' }}>
            No contracts found for this corporate organization yet.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Package</th>
                <th>Contract Value</th>
                <th>Term Window</th>
                <th>Auto-Renew</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((c) => (
                <tr key={c.id}>
                  <td><strong>{c.package_name}</strong></td>
                  <td>{formatMoney(c.currency_code, c.contract_value)}</td>
                  <td>{c.start_date} – {c.end_date}</td>
                  <td>{c.auto_renew ? 'Enabled' : 'Manual'}</td>
                  <td><span className="badge-pill">{c.status.toUpperCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Sponsorship Invoices &amp; Receipts</h2>
            <div className="section-sub">Official tax &amp; CSR billing records for ESG financial reconciliation</div>
          </div>
          <span className="badge-pill">
            <CreditCard size={13} />
            {invoices.length} Invoice{invoices.length === 1 ? '' : 's'}
          </span>
        </div>

        {invoices.length === 0 ? (
          <div style={{ fontSize: 13, color: 'var(--slate-500)', padding: '12px 0' }}>
            No billing invoices issued yet.
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice No.</th>
                <th>Allocation</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Due Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td><strong>{inv.invoice_number}</strong></td>
                  <td>
                    {inv.sponsored_frames_count} frames • {inv.sponsored_fragments_count.toLocaleString()} frags
                  </td>
                  <td>{formatMoney(inv.currency_code, inv.total_amount)}</td>
                  <td style={{ textTransform: 'capitalize' }}>{inv.payment_method.replace(/_/g, ' ')}</td>
                  <td>{inv.due_date}</td>
                  <td><span className="badge-pill">{inv.status.toUpperCase()}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Enterprise Conservation Packages</h2>
            <div className="section-sub">Expand reef or mangrove sponsorship tiers for upcoming FY reporting cycles</div>
          </div>
          <span className="badge-pill">
            <Package size={13} />
            {packages.length} Tier{packages.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid-2">
          {packages.map((pkg) => (
            <div
              key={pkg.id}
              style={{
                border: '1px solid var(--slate-200)',
                borderRadius: 14,
                padding: 16,
                background: 'var(--slate-50)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span className="badge-pill">{pkg.sku_code}</span>
                  {pkg.includes_plaque && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--teal-700)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={13} /> Subsea Laser Plaque
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: 'var(--navy-900)', marginBottom: 4 }}>{pkg.name}</div>
                <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--teal-700)', marginBottom: 8 }}>
                  {formatMoney(pkg.currency_code, pkg.price_amount)}
                </div>
                <div style={{ fontSize: 12, color: 'var(--slate-600)', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <span>{pkg.spider_frames_count} Spider Frames</span>
                  <span>• {pkg.coral_fragments_count.toLocaleString()} Coral Fragments</span>
                  {pkg.tree_seedlings_count > 0 && <span>• {pkg.tree_seedlings_count.toLocaleString()} Mangrove Seedlings</span>}
                </div>
              </div>
              <button
                type="button"
                className="btn-navy"
                style={{ alignSelf: 'flex-start', fontSize: 12 }}
                onClick={() => onRequestPackageInfo(pkg)}
              >
                <Building2 size={14} /> Request Expansion Proposal
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
