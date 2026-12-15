// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { AppRuntime } from '../src/domain/fitness/AppRuntime';
import { fitnessCatalog } from '../src/domain/fitness';
import { generateSpec } from '../src/engine/generate';
import { vec } from '../src/engine/vector';
import { mount, settle } from './render';

const spec = generateSpec({ id: 'gym', name: 'Gym', primary: '#336699', vector: vec({ energy: 0.8, density: 0.8 }), features: { classes: true } }, fitnessCatalog);
const img = { uri: 'data:image/png;base64,' };

const buttonsOn = async (screen: string) => {
  const { el, root } = await mount(<AppRuntime spec={spec} logo={img} photo={img} initialScreen={screen} />);
  await settle(200);
  const found = Array.from(el.querySelectorAll<HTMLElement>('[data-action]')).map((b) => ({ action: b.dataset.action, emphasis: b.dataset.emphasis, tone: b.dataset.tone }));
  root.unmount();
  return found;
};

describe('built-in screens draw the emphasis the spec ranked', () => {
  it('a program the member follows: leaving it is quiet and neutral', async () => {
    expect(await buttonsOn('program')).toEqual([{ action: 'leave-program', emphasis: 'low', tone: 'neutral' }]);
  });

  it('profile: deleting the account is low and danger', async () => {
    expect(await buttonsOn('profile')).toContainEqual({ action: 'delete-account', emphasis: 'low', tone: 'danger' });
  });
});
