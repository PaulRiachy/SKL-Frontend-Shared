// ADR-001: one role per app.
import { roleGate } from '../roleGate';

describe('roleGate', () => {
  it('accepts a user who has the app role', () => {
    expect(roleGate({ roles: ['student'] }, 'student')).toEqual({ ok: true });
    expect(roleGate({ roles: ['parent', 'teacher'] }, 'teacher')).toEqual({ ok: true });
  });

  it('refuses a user without it', () => {
    expect(roleGate({ roles: ['parent'] }, 'student')).toEqual({ ok: false, code: 'WRONG_ROLE' });
    expect(roleGate({ roles: [] }, 'teacher')).toEqual({ ok: false, code: 'WRONG_ROLE' });
  });
});
