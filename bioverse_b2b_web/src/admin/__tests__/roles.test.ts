import { canAccess, canEditProjects, defaultPathFor, menuFor } from '../roles';

const labels = (role: string) => menuFor(role).map((m) => m.section);

describe('role to menu mapping', () => {
  it('super_admin sees everything', () => {
    expect(labels('super_admin')).toEqual(['projects', 'zones', 'evidence', 'reviews', 'news']);
  });

  it('operations sees projects, zones, field evidence and mission reviews', () => {
    expect(labels('operations')).toEqual(['projects', 'zones', 'evidence', 'reviews']);
    expect(canAccess('operations', 'news')).toBe(false);
  });

  it('content only sees news', () => {
    expect(labels('content')).toEqual(['news']);
    expect(defaultPathFor('content')).toBe('/admin/news');
    expect(canAccess('content', 'projects')).toBe(false);
  });

  it('finance and support get a read-only project list', () => {
    for (const role of ['finance', 'support']) {
      expect(labels(role)).toEqual(['projects']);
      expect(canEditProjects(role)).toBe(false);
      expect(canAccess(role, 'zones')).toBe(false);
    }
    expect(canEditProjects('operations')).toBe(true);
    expect(canEditProjects('super_admin')).toBe(true);
  });

  it('unknown roles get nothing', () => {
    expect(menuFor('owner')).toEqual([]);
    expect(menuFor(undefined)).toEqual([]);
    expect(defaultPathFor('owner')).toBeNull();
    expect(canAccess('owner', 'projects')).toBe(false);
  });

  it('menu labels are sentence case, not all caps', () => {
    for (const m of menuFor('super_admin')) {
      expect(m.label).not.toBe(m.label.toUpperCase());
      expect(m.label.slice(1)).toBe(m.label.slice(1).toLowerCase());
    }
  });
});
