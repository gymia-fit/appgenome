import type { ComponentType } from 'react';
import { CommunityCircle, CommunityLeaderboard } from './screens/community';
import { HomeCommand } from './screens/command';
import { BodyMetrics, ClassesTimetable, CoachInbox, NutritionMacros } from './screens/complex';
import { HomeFocus } from './screens/focus';
import { HomeDashboard, HomeSanctuary } from './screens/home';
import { LegalBasic, ProfileSettings, ShopGrid } from './screens/account';
import { ProgressCharts, ProgressJournal } from './screens/progress';
import { SessionFlow, SessionHud } from './screens/session';
import { TrainCollections, TrainList } from './screens/train';
import { ClassPage, ExercisePage, LogPage, ProgramPage, WorkoutPage } from './screens/detail';
import { WelcomeSingle, WelcomeSteps } from './screens/welcome';
import { HubHome } from './nav/hub-home';
import { RailTop } from './nav/rail-top';
import { TabsBottom } from './nav/tabs-bottom';
import { TabsMore } from './nav/tabs-more';

/**
 * Archetype id (from the catalog) -> renderer. tests/domain.test.ts checks
 * that every catalog archetype has an entry here.
 */
export const SCREEN_RENDERERS: Record<string, ComponentType> = {
  'home.dashboard': HomeDashboard,
  'home.sanctuary': HomeSanctuary,
  'home.focus': HomeFocus,
  'home.command': HomeCommand,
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
  'classes.timetable': ClassesTimetable,
  'nutrition.macros': NutritionMacros,
  'body.metrics': BodyMetrics,
  'coach.inbox': CoachInbox,
  'workout.page': WorkoutPage,
  'exercise.page': ExercisePage,
  'log.page': LogPage,
  'program.page': ProgramPage,
  'class.page': ClassPage,
  'welcome.steps': WelcomeSteps,
  'welcome.single': WelcomeSingle,
};

export const NAV_RENDERERS: Record<string, ComponentType> = {
  'tabs.bottom': TabsBottom,
  'hub.home': HubHome,
  'rail.top': RailTop,
  'tabs.more': TabsMore,
};
