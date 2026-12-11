import type { ComponentType } from 'react';
import { CommunityCircle, CommunityLeaderboard } from './screens/community';
import { HomeDashboard, HomeSanctuary } from './screens/home';
import { LegalBasic, ProfileSettings, ShopGrid } from './screens/account';
import { ProgressCharts, ProgressJournal } from './screens/progress';
import { SessionFlow, SessionHud } from './screens/session';
import { TrainCollections, TrainList } from './screens/train';
import { HubHome } from './nav/hub-home';
import { RailTop } from './nav/rail-top';
import { TabsBottom } from './nav/tabs-bottom';

/**
 * Archetype id (from the catalog) -> renderer. tests/registry.test.ts checks
 * that every catalog archetype has an entry here.
 */
export const SCREEN_RENDERERS: Record<string, ComponentType> = {
  'home.dashboard': HomeDashboard,
  'home.sanctuary': HomeSanctuary,
  'train.list': TrainList,
  'train.collections': TrainCollections,
  'session.hud': SessionHud,
  'session.flow': SessionFlow,
  'progress.charts': ProgressCharts,
  'progress.journal': ProgressJournal,
  'community.leaderboard': CommunityLeaderboard,
  'community.circle': CommunityCircle,
  'shop.grid': ShopGrid,
  'profile.settings': ProfileSettings,
  'legal.basic': LegalBasic,
};

export const NAV_RENDERERS: Record<string, ComponentType> = {
  'tabs.bottom': TabsBottom,
  'hub.home': HubHome,
  'rail.top': RailTop,
};
