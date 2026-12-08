import { palette, makeElevation } from '../tokens';
import { contrastRatio as contrast } from '../contrast';
import { onSubject, onSubjectFor, roleThemes, subjectColor, subjectColors, type Role } from '../roleThemes';
import { typeStyles } from '../typography';

const modes = ['light', 'dark'] as const;
const roles: Role[] = ['student', 'parent', 'teacher'];
const statuses = ['success', 'warning', 'danger', 'info'] as const;

describe('palette', () => {
  it('light and dark define the same tokens', () => {
    expect(Object.keys(palette.dark).sort()).toEqual(Object.keys(palette.light).sort());
  });

  it.each(modes)('%s: primary text reaches 4.5:1 on bg and surface', mode => {
    const p = palette[mode];
    expect(contrast(p.text, p.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(p.text, p.surface)).toBeGreaterThanOrEqual(4.5);
  });

  // Blueprint values: light textMuted on bg is 4.27:1 (ADR-009 flags it). Guard against regressions.
  it.each(modes)('%s: muted text stays at least 4.2:1 on bg and surface', mode => {
    const p = palette[mode];
    expect(contrast(p.textMuted, p.bg)).toBeGreaterThanOrEqual(4.2);
    expect(contrast(p.textMuted, p.surface)).toBeGreaterThanOrEqual(4.2);
  });

  // Blueprint status colours on their soft tints are 3.0–5.0:1 (ADR-009; C29 StatusBadge resolves).
  it.each(modes)('%s: status colours reach 3:1 on their Soft tint', mode => {
    const p = palette[mode];
    statuses.forEach(st => {
      expect(contrast(p[st], p[`${st}Soft`])).toBeGreaterThanOrEqual(3);
    });
  });

  // ADR-015: badge text uses the …On tones, which must pass 4.5:1 on their Soft fill.
  it.each(modes)('%s: …On text reaches 4.5:1 on its Soft tint (StatusBadge)', mode => {
    const p = palette[mode];
    statuses.forEach(st => {
      expect(contrast(p[`${st}On`], p[`${st}Soft`])).toBeGreaterThanOrEqual(4.5);
    });
    expect(contrast(p.neutralOn, p.neutralSoft)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('role themes', () => {
  it.each(roles)('%s: onAccent reaches 3:1 (bold/large text) on accent in both modes', role => {
    modes.forEach(mode => {
      const r = roleThemes[role][mode];
      expect(contrast(r.onAccent, r.accent)).toBeGreaterThanOrEqual(3);
    });
  });

  it.each(roles)('%s: the accent fill (headers, heroes) carries white at 3:1 in both modes, light = accent (ADR-018)', role => {
    modes.forEach(mode => {
      const r = roleThemes[role][mode];
      expect(r.onAccentFill).toBe('#FFFFFF');
      expect(contrast(r.onAccentFill, r.accentFill)).toBeGreaterThanOrEqual(3);
    });
    expect(roleThemes[role].light.accentFill).toBe(roleThemes[role].light.accent);
  });

  // Light pairs are blueprint values (parent is 2.9:1, ADR-009). The dark pairs are ours: keep them at 3:1.
  it.each(roles)('%s: dark accent reaches 3:1 on dark accentSoft', role => {
    const r = roleThemes[role].dark;
    expect(contrast(r.accent, r.accentSoft)).toBeGreaterThanOrEqual(3);
  });

  it('uses the blueprint accents in light mode', () => {
    expect(roleThemes.student.light.accent).toBe('#0F9D8F');
    expect(roleThemes.parent.light.accent).toBe('#E8663D');
    expect(roleThemes.teacher.light.accent).toBe('#5B4BDB');
  });
});

describe('subjectColor', () => {
  it('prefers the CMS colour, then the known code, then a stable fallback', () => {
    expect(subjectColor('M', '#123456')).toBe('#123456');
    expect(subjectColor('Ar')).toBe(subjectColors.Ar);
    expect(subjectColor('Chem')).toBe(subjectColor('Chem'));
    expect(Object.values(subjectColors)).toContain(subjectColor('Chem'));
  });

  // Prototype colours: Hi/PE/Ph are 2.1–2.8:1 with white (ADR-009). Guard the floor until design decides.
  it('subject labels stay at least 2:1 on every subject colour', () => {
    Object.values(subjectColors).forEach(c => expect(contrast(onSubject, c)).toBeGreaterThanOrEqual(2));
  });

  // ADR-015: onSubjectFor picks white or dark text. All reach 4.5:1 except En (#6366F1, 4.47:1 with white).
  it('onSubjectFor reaches 4.5:1 on every subject colour except En (4.4 floor)', () => {
    Object.entries(subjectColors).forEach(([code, c]) => {
      expect(contrast(onSubjectFor(c), c)).toBeGreaterThanOrEqual(code === 'En' ? 4.4 : 4.5);
    });
    expect(onSubjectFor(subjectColors.Hi)).not.toBe(onSubject);
    expect(onSubjectFor(subjectColors.Ar)).toBe(onSubject);
  });
});

describe('elevation and type', () => {
  it('uses borders instead of shadows in dark mode', () => {
    expect(makeElevation('dark').card.borderWidth).toBe(1);
    expect(makeElevation('dark').card.shadowOpacity).toBeUndefined();
    expect(makeElevation('light').card.shadowOpacity).toBe(0.06);
  });

  it('Arabic styles are one size larger and use IBM Plex Sans Arabic', () => {
    expect(typeStyles.latin.body.fontSize).toBe(15);
    expect(typeStyles.arabic.body.fontSize).toBe(16);
    expect(typeStyles.arabic.body.fontFamily).toMatch(/^IBMPlexSansArabic/);
    expect(typeStyles.latin.display.fontFamily).toBe('PlusJakartaSans-ExtraBold');
  });

  it('overline is uppercase with letter spacing in Latin only', () => {
    expect(typeStyles.latin.overline.textTransform).toBe('uppercase');
    expect(typeStyles.arabic.overline.textTransform).toBeUndefined();
    expect(typeStyles.arabic.overline.letterSpacing).toBeUndefined();
  });
});

describe('calendar event colours (ADR-020)', () => {
  const { EVENT_COLORS } = require('../eventColors') as typeof import('../eventColors');
  it('dots and bars reach 3:1, day numbers 4.5:1 on surface, in both modes', () => {
    modes.forEach(mode => {
      const p = palette[mode] as unknown as Record<string, string>;
      Object.values(EVENT_COLORS).forEach(({ hue, text }) => {
        expect(contrast(p[hue], p.surface)).toBeGreaterThanOrEqual(3);
        expect(contrast(p[text], p.surface)).toBeGreaterThanOrEqual(4.5);
      });
    });
  });
});
