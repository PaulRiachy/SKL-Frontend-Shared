// The backend's /cms/config (ADR-047): items say id/order, any section may be missing, null, {} or [].
import type { CmsConfigWire } from '../../../api/types/config';
import { normalizeCmsConfig } from '../normalize';

describe('normalizeCmsConfig', () => {
  it('empty sections fall back to the built-in menu of the role', () => {
    const cms = normalizeCmsConfig({ academicConfig: {}, quickAccess: {}, sidebar: [] }, 'teacher', 'en');
    expect(cms.sidebar.length).toBeGreaterThan(0);
    expect(cms.quickAccess.items.length).toBeGreaterThan(0);
    expect(cms.sidebar.some(g => g.items.some(i => i.key === 'classes'))).toBe(true);
  });

  it('a config with every key left out does not throw', () => {
    const cms = normalizeCmsConfig({}, 'student', 'ar');
    expect(cms.direction).toBe('rtl');
    expect(cms.academicConfig).toEqual({});
    expect(cms.settings).toEqual({});
    expect(cms.links.privacyPolicy).toBeUndefined();
  });

  it('reads id/order items and sorts groups by order', () => {
    const wire: CmsConfigWire = {
      sidebar: [
        { id: 'b', order: 2, label: 'Second', items: [{ id: 'grades', order: 1, label: 'Marks', icon: 'star' }] },
        { id: 'a', order: 1, items: [{ id: 'home', order: 1, label: 'Start', isEnabled: false }, { id: 'agenda' }] },
      ],
      quickAccess: { items: [{ id: 'homework', order: 3, label: 'HW' }, { id: 'grades', order: 1, label: 'Marks', badgeKey: null }] },
    };
    const cms = normalizeCmsConfig(wire, 'student', 'en');
    expect(cms.sidebar.map(g => g.key)).toEqual(['a', 'b']);
    expect(cms.sidebar[0].items[0]).toMatchObject({ key: 'home', sortOrder: 1, isEnabled: false, label: 'Start' });
    expect(cms.sidebar[0].items[1]).toMatchObject({ key: 'agenda', icon: 'circle', isEnabled: true, badgeKey: null });
    expect(cms.sidebar[1].items[0]).toMatchObject({ key: 'grades', icon: 'star' });
    expect(cms.quickAccess.items.map(i => i.key)).toEqual(['homework', 'grades']);
    expect(cms.quickAccess.columns).toBeGreaterThan(0);
  });

  it('a flat sidebar becomes one group without a heading', () => {
    const cms = normalizeCmsConfig({ sidebar: [{ id: 'home', order: 1, label: 'Home' }] }, 'student', 'en');
    expect(cms.sidebar).toEqual([
      { key: 'main', label: null, items: [expect.objectContaining({ key: 'home', label: 'Home' })] },
    ]);
  });

  it('keeps the academic configuration, theme and school as sent', () => {
    const cms = normalizeCmsConfig(
      {
        academicConfig: { academicYear: '2026-2027', bellSchedules: [{ gradeLevels: ['EB9'], dayStart: '07:40', dayEnd: '15:00', breaks: [] }] },
        theme: { accentToken: 'teal', accentColor: 'teal-hex' },
        school: { name: 'Al-Arz', nameAr: 'الأرز' },
      },
      'student',
      'en',
    );
    expect(cms.academicConfig.bellSchedules?.[0].dayStart).toBe('07:40');
    expect(cms.theme.accentToken).toBe('teal');
    expect(cms.school.name).toBe('Al-Arz');
  });
});
