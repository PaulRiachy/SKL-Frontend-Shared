// C17: server text sits on the side of its own script, whatever the layout direction.
import { alignForScript } from '../scriptAlign';

it('LTR layout: Arabic on the right, Latin on the left', () => {
  expect(alignForScript('تحسّن ملحوظ في التعبير.', false)).toBe('right');
  expect(alignForScript('Great progress in geometry.', false)).toBe('left');
});

it("RTL layout (left/right = start/end on Android): Arabic at the start, Latin at the end", () => {
  expect(alignForScript('تحسّن ملحوظ في التعبير.', true)).toBe('left');
  expect(alignForScript('Des progrès réguliers.', true)).toBe('right');
});
