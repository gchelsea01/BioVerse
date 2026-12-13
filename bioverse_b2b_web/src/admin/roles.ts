// Role -> menu mapping for the admin console. Backend roles come from
// platform_admins.role (super_admin, operations, finance, content, support).

export type AdminRole = 'super_admin' | 'operations' | 'finance' | 'content' | 'support';
export type AdminSection = 'projects' | 'zones' | 'evidence' | 'reviews' | 'incidents' | 'news' | 'audit';

export const ADMIN_ROLES: AdminRole[] = ['super_admin', 'operations', 'finance', 'content', 'support'];

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as string[]).includes(value);
}

export const ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super admin',
  operations: 'Operations',
  finance: 'Finance',
  content: 'Content',
  support: 'Support',
};

export interface SectionMeta {
  section: AdminSection;
  label: string;
  path: string;
  description: string;
}

// Menu order is the order shown in the sidebar.
export const SECTIONS: SectionMeta[] = [
  {
    section: 'projects',
    label: 'Projects',
    path: '/admin/projects',
    description: 'Donation projects donors can support in the app',
  },
  {
    section: 'zones',
    label: 'Zones',
    path: '/admin/zones',
    description: 'Restoration sites that projects belong to',
  },
  {
    section: 'evidence',
    label: 'Field evidence',
    path: '/admin/evidence',
    description: 'Month 1, 3 and 6 growth photos for adopted units',
  },
  {
    section: 'reviews',
    label: 'Mission reviews',
    path: '/admin/reviews',
    description: 'Approve or reject mission photos sent by users',
  },
  {
    section: 'incidents',
    label: 'Incidents',
    path: '/admin/incidents',
    description: 'Report and resolve bleaching, disease, or reef telemetry incidents',
  },
  {
    section: 'news',
    label: 'News',
    path: '/admin/news',
    description: 'Articles shown in the app news feed',
  },
  {
    section: 'audit',
    label: 'Audit logs',
    path: '/admin/audit',
    description: 'Security and administrative mutation trail across platform entities',
  },
];

const ACCESS: Record<AdminRole, AdminSection[]> = {
  super_admin: ['projects', 'zones', 'evidence', 'reviews', 'incidents', 'news', 'audit'],
  operations: ['projects', 'zones', 'evidence', 'reviews', 'incidents'],
  content: ['news'],
  finance: ['projects', 'audit'],
  support: ['projects', 'audit'],
};

export function canAccess(role: string | null | undefined, section: AdminSection): boolean {
  if (!isAdminRole(role)) return false;
  return ACCESS[role].includes(section);
}

export function menuFor(role: string | null | undefined): SectionMeta[] {
  if (!isAdminRole(role)) return [];
  return SECTIONS.filter((s) => ACCESS[role].includes(s.section));
}

/** Create and edit projects (backend: super_admin, operations). Finance and support only read. */
export function canEditProjects(role: string | null | undefined): boolean {
  return role === 'super_admin' || role === 'operations';
}

export function defaultPathFor(role: string | null | undefined): string | null {
  const menu = menuFor(role);
  return menu.length ? menu[0].path : null;
}
