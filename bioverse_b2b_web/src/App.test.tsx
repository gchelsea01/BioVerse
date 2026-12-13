import { fireEvent, render, screen } from '@testing-library/react';
import { App } from './App';

describe('Bioverse B2B Portal', () => {
  it('renders corporate login and enters interactive demo across all 6 B2B screens', () => {
    render(<App />);

    expect(screen.getByText('Bioverse B2B Portal')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Open Admin Console/i })).toHaveAttribute('href', '/admin');
    fireEvent.click(screen.getByRole('button', { name: /Open Interactive Demo/i }));

    // 1. Dashboard Overview KPIs, SROI, Brand Asset, Biodiversity table
    expect(screen.getByText('B2B ESG Compliance Dashboard')).toBeInTheDocument();
    expect(screen.getByText('12,450')).toBeInTheDocument();
    expect(screen.getAllByText('84.20%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('1 : 4.12')).toBeInTheDocument();
    expect(screen.getByText('Hard Coral Cover Percentage')).toBeInTheDocument();

    // 2. Visual Proof & Telemetry + Month filter
    fireEvent.click(screen.getByRole('button', { name: /Visual Proof/i }));
    expect(screen.getByText('Visual Proof & Subsea Telemetry')).toBeInTheDocument();
    expect(screen.getByText('27.4 °C (Normal)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Month 3' }));
    expect(screen.getByText('Accelerated Spreading')).toBeInTheDocument();

    // 3. ESG Reports
    fireEvent.click(screen.getByRole('button', { name: /ESG Reports/i }));
    expect(screen.getByText('Audit-Ready Download Center')).toBeInTheDocument();
    expect(screen.getByText('ESG Audit Report Archive')).toBeInTheDocument();

    // 4. Contracts & Sponsorship Billing
    fireEvent.click(screen.getByRole('button', { name: /Contracts & Billing/i }));
    expect(screen.getByText('Active Sponsorship Agreements')).toBeInTheDocument();
    expect(screen.getByText('INV/BV/2026/0104')).toBeInTheDocument();

    // 5. Brand Assets & Diver Maintenance
    fireEvent.click(screen.getByRole('button', { name: /Brand Assets/i }));
    expect(screen.getByText(/Subsea Laser Plaque Visualizer/i)).toBeInTheDocument();
    expect(screen.getByText('Plaque Specifications')).toBeInTheDocument();

    // 5. Settings & RBAC
    fireEvent.click(screen.getByRole('button', { name: /Settings/i }));
    expect(screen.getByText('ESG Team & External Auditor Access (RBAC)')).toBeInTheDocument();
    expect(screen.getByText('PwC External Auditor')).toBeInTheDocument();
  });
});
