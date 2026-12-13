import { defineComponent } from '../../../../src/app-dir';

export default defineComponent({
  label: 'Next class',
  describe: 'The next class the member booked: name and start time, one tap to its page.',
  props: { title: 'string', startsAt: 'string', id: 'string' },
  about: 'classes',
  links: ['class'],
  priority: 8,
});
