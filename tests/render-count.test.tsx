// @vitest-environment happy-dom
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { act } from 'react';
import { StatTile } from '../src/archetypes/ui/blocks';
import { Avatar, Badge } from '../src/archetypes/ui/controls';
import { DateTile, Icon, IconTile } from '../src/archetypes/ui/kit';
import { Divider, ProgressLine, Txt } from '../src/archetypes/ui/primitives';
import { NavProvider, useNav, useNavActions, type NavActions } from '../src/runtime/router';
import { AppgenomeProvider, skeletonDesign, useTheme } from '../src/ui';
import type { Theme } from '../src/runtime/theme';
import { mount, settle } from './render';

describe('no unnecessary re-renders', () => {
  it('leaf components are memoised (same props, no render)', () => {
    for (const C of [Txt, Icon, Badge, Avatar, Divider, ProgressLine, IconTile, DateTile, StatTile]) {
      expect((C as unknown as { $$typeof: symbol }).$$typeof, (C as { displayName?: string }).displayName).toBe(Symbol.for('react.memo'));
    }
  });

  it('a parent re-render does not re-render consumers of the theme', async () => {
    const themes: Theme[] = [];
    const Probe = () => {
      themes.push(useTheme());
      return null;
    };
    const probe = <Probe />;
    const brand = skeletonDesign();
    let bump = () => {};
    const Parent = () => {
      const [n, setN] = useState(0);
      bump = () => setN(n + 1);
      return <AppgenomeProvider brand={brand}>{probe}</AppgenomeProvider>;
    };
    await mount(<Parent />);
    const before = themes.length;
    expect(before).toBeGreaterThan(0);
    await act(async () => bump());
    await settle();
    expect(themes.length).toBe(before);
    expect(new Set(themes).size).toBe(1);
  });

  it('components that only navigate do not re-render when the route changes', async () => {
    let actionRenders = 0;
    let routeRenders = 0;
    let actions: NavActions | null = null;
    const Buttonish = () => {
      actionRenders += 1;
      actions = useNavActions();
      return null;
    };
    const Header = () => {
      routeRenders += 1;
      useNav();
      return null;
    };
    const buttonish = <Buttonish />;
    const header = <Header />;
    await mount(
      <NavProvider initial="home">
        {buttonish}
        {header}
      </NavProvider>,
    );
    const [a0, r0] = [actionRenders, routeRenders];
    await act(async () => actions!.go('detail', { id: '1' }));
    await act(async () => actions!.back());
    expect(actionRenders).toBe(a0);
    expect(routeRenders).toBe(r0 + 2);
  });
});
