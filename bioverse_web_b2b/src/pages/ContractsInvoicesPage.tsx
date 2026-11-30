import { FileText, Receipt, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  fetchClientContracts,
  fetchClientInvoices,
  getStoredToken,
  type BackendContractDTO,
  type BackendInvoiceDTO,
} from '../services/b2bApi';

interface ContractsInvoicesPageProps {
  isLiveApi: boolean;
  onNotify: (msg: string) => void;
}

const DEMO_CONTRACTS: BackendContractDTO[] = [
  {
    id: 'ctr-demo-001',
    company_id: 'comp-demo',
    package_id: 'pkg-enterprise',
    package_name: 'Ridge-to-Reef Enterprise Suite',
    status: 'active',
    currency_code: 'USD',
    contract_value: '12500.00',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    auto_renew: true,
    created_at: '2026-01-01T00:00:00Z',
  },
];

const DEMO_INVOICES: BackendInvoiceDTO[] = [
  {
    id: 'inv-demo-001',
    invoice_number: 'INV-B2B-20260115-A1B2C3',
    company_id: 'comp-demo',
    contract_id: 'ctr-demo-001',
    sponsored_frames_count: 10,
    sponsored_fragments_count: 150,
    currency_code: 'USD',
    total_amount: '12500.00',
    settlement_currency_code: 'IDR',
    settlement_amount: '198750000.00',
    payment_method: 'virtual_account',
    payment_provider: 'xendit',
    status: 'paid',
    due_date: '2026-01-30',
    paid_at: '2026-01-18T08:15:00Z',
    created_at: '2026-01-15T04:00:00Z',
  },
];

export function ContractsInvoicesPage({
  isLiveApi,
  onNotify,
}: ContractsInvoicesPageProps) {
  const [contracts, setContracts] = useState<BackendContractDTO[]>(DEMO_CONTRACTS);
  const [invoices, setInvoices] = useState<BackendInvoiceDTO[]>(DEMO_INVOICES);
  const [loading, setLoading] = useState(false);

  async function loadData() {
    const token = getStoredToken();
    if (!isLiveApi || !token) {
      setContracts(DEMO_CONTRACTS);
      setInvoices(DEMO_INVOICES);
      return;
    }
    setLoading(true);
    try {
      const [c, inv] = await Promise.all([
        fetchClientContracts(token),
        fetchClientInvoices(token),
      ]);
      setContracts(c);
      setInvoices(inv);
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'Failed loading contracts & invoices'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, [isLiveApi]);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FileText className="h-5 w-5 text-[#2CACAD]" />
            <div>
              <h2 className="font-heading text-base font-bold text-[#02364A]">
                Active Sponsorship Contracts
              </h2>
              <p className="text-xs text-[#5C838C]">
                {isLiveApi
                  ? 'Synced from /v1/b2b/contracts'
                  : 'Demo data — connect Live B2B API to view corporate contracts'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBE8E3] bg-[#F3FBF9] px-3 py-1.5 text-xs font-semibold text-[#024D60] hover:bg-[#EAF8F6] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5F2F0] text-[11px] font-bold tracking-wider text-[#5C838C] uppercase">
                <th className="py-2.5 pr-4">Package</th>
                <th className="py-2.5 pr-4">Value</th>
                <th className="py-2.5 pr-4">Period</th>
                <th className="py-2.5 pr-4">Auto-Renew</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF7F6]">
              {contracts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-[#5C838C]">
                    No corporate contracts recorded yet.
                  </td>
                </tr>
              ) : (
                contracts.map((c) => (
                  <tr key={c.id} className="text-[#02364A]">
                    <td className="py-3 pr-4 font-semibold">
                      {c.package_name || c.package_id}
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      {c.currency_code} {c.contract_value}
                    </td>
                    <td className="py-3 pr-4 text-[#4C737C]">
                      {c.start_date.slice(0, 10)} → {c.end_date.slice(0, 10)}
                    </td>
                    <td className="py-3 pr-4">{c.auto_renew ? 'Yes' : 'No'}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-[#EAF8F6] px-2.5 py-0.5 text-[11px] font-bold text-[#0E7A7C] uppercase">
                        {c.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl border border-[#DCECE9] bg-white p-5 shadow-xs">
        <div className="mb-4 flex items-center gap-2.5">
          <Receipt className="h-5 w-5 text-[#2CACAD]" />
          <div>
            <h2 className="font-heading text-base font-bold text-[#02364A]">
              Sponsorship Billing Invoices
            </h2>
            <p className="text-xs text-[#5C838C]">
              Multi-currency FX settlement snapshots &amp; frame provisioning records
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5F2F0] text-[11px] font-bold tracking-wider text-[#5C838C] uppercase">
                <th className="py-2.5 pr-4">Invoice #</th>
                <th className="py-2.5 pr-4">Allocation</th>
                <th className="py-2.5 pr-4">Amount</th>
                <th className="py-2.5 pr-4">Settlement</th>
                <th className="py-2.5 pr-4">Due Date</th>
                <th className="py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF7F6]">
              {invoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#5C838C]">
                    No sponsorship invoices found.
                  </td>
                </tr>
              ) : (
                invoices.map((inv) => (
                  <tr key={inv.id} className="text-[#02364A]">
                    <td className="py-3 pr-4 font-mono font-semibold">
                      {inv.invoice_number}
                    </td>
                    <td className="py-3 pr-4">
                      {inv.sponsored_frames_count} frames / {inv.sponsored_fragments_count} fragments
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      {inv.currency_code} {inv.total_amount}
                    </td>
                    <td className="py-3 pr-4 font-mono text-[#4C737C]">
                      {inv.settlement_currency_code} {inv.settlement_amount}
                    </td>
                    <td className="py-3 pr-4 text-[#4C737C]">
                      {inv.due_date.slice(0, 10)}
                    </td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          inv.status === 'paid'
                            ? 'bg-[#E3F7ED] text-[#117A4B]'
                            : 'bg-[#FFF5E5] text-[#A85F00]'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
