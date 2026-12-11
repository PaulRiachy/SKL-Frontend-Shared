// C07: §6h hook against the mock backend (spec-help.md #111): Accept-Language, teacher-only categories.
import { configureApi } from '../../../api/client';
import { DEMO_LOGINS } from '../../../mocks/seed/people';
import { renderHook, signInAs, setupMockBackend, waitFor } from '../../../mocks/__testutils__/mockApi';
import { useHelp } from '../api';

setupMockBackend();

describe('useHelp', () => {
  it('parent EN: school contacts and FAQs, no supportCategories', async () => {
    await signInAs(DEMO_LOGINS.parent);
    const h = await renderHook(() => useHelp('en'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    const help = h.current().data!;
    expect(help.school).toEqual({
      name: 'Al-Arz School',
      location: 'Achrafieh, Beirut',
      officeHours: ['Mon–Fri 07:30–14:30'],
      phone: '+9611200450',
      email: 'info@alarz.edu.lb',
    });
    expect(help.faqs[0]).toMatchObject({ id: 'pay-fees', question: 'How do I pay tuition and bus fees?', sortOrder: 1 });
    expect(help).toHaveProperty('supportCategories', null);
  });

  it('teacher FR: translated, with supportCategories', async () => {
    configureApi({ acceptLanguage: () => 'fr' });
    await signInAs(DEMO_LOGINS.teacher);
    const h = await renderHook(() => useHelp('fr'));
    await waitFor(() => expect(h.current().isSuccess).toBe(true));
    expect(h.current().data!.school.location).toBe('Achrafieh, Beyrouth');
    expect(h.current().data!.faqs[3].question).toBe("Je n'arrive pas à me connecter");
    expect(h.current().data!.supportCategories).toEqual(['account', 'technical', 'other']);
  });
});
