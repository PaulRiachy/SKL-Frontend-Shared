// C40 (ADR-047): the backend leaves out many null fields. With `omitNulls` the mock does the same, so a
// screen or hook that only copes with `null` fails here and not on the phone.
import { api } from '../../api/client';
import { endpoints } from '../../api/endpoints';
import { configureMock } from '../../api/transport/mock';
import { DEMO_LOGINS } from '../seed/people';
import { signInAs, setupMockBackend } from '../__testutils__/mockApi';

setupMockBackend();

describe('omitNulls', () => {
  it('drops null members from every body and keeps array items', async () => {
    configureMock({ omitNulls: true });
    const login = await signInAs(DEMO_LOGINS.student);
    expect(login.user).not.toHaveProperty('homeroomClassId');
    const profile = await api.call(endpoints.config.profile);
    expect(profile).not.toHaveProperty('children');
  });

  it('is off by default: the null shapes stay', async () => {
    const login = await signInAs(DEMO_LOGINS.student);
    expect(login.user).toHaveProperty('homeroomClassId', null);
  });
});
