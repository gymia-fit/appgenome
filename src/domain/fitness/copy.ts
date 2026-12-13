import { useApp, type AppContextValue } from '../../runtime/app-context';

/** Copy per tone. A real app would key these per locale as well. */

type Copy = {
  greeting: (name: string) => string;
  start: string;
  logSet: string;
  rest: string;
  skip: string;
  finish: string;
  doneTitle: string;
  doneBody: string;
  pickWorkout: string;
  streak: (n: number) => string;
  empty: string;
  cheer: string;
  composer: string;
  intention: string;
  /** Heading over today's suggested session. */
  today: string;
  /** Title of the workout library. */
  library: string;
  /** Totals line in the progress journal. */
  totals: (sessions: number, hours: number) => string;
  /** Fallback note for a logged session. */
  sessionNote: (minutes: number) => string;
};

/** Nouns every tone starts from; gym types override them (yoga says "practice"). */
const NOUNS: Pick<Copy, 'today' | 'library' | 'totals' | 'sessionNote'> = {
  today: "Today's workout",
  library: 'Workouts',
  totals: (s, h) => `${s} sessions, ${h} hours trained.`,
  sessionNote: (m) => `${m} minutes.`,
};

const COPY: Record<string, Omit<Copy, keyof typeof NOUNS> & Partial<typeof NOUNS>> = {
  hype: {
    greeting: (n) => `Let's go, ${n}`,
    start: 'Start now',
    logSet: 'Log set',
    rest: 'Recover',
    skip: 'Skip',
    finish: 'Finish',
    doneTitle: 'Crushed it',
    doneBody: 'Another one in the books.',
    pickWorkout: 'Pick your fight',
    streak: (n) => `${n}-day streak. Keep it alive.`,
    empty: 'Nothing here yet. Be first.',
    cheer: 'Hype',
    composer: 'Share a win…',
    intention: 'Every rep counts.',
  },
  calm: {
    greeting: (n) => `Welcome back, ${n}`,
    start: 'Begin practice',
    logSet: 'Done',
    rest: 'Breathe',
    skip: 'Continue',
    finish: 'Close practice',
    doneTitle: 'Well done',
    doneBody: 'Take a moment to notice how you feel.',
    pickWorkout: 'Choose a practice',
    streak: (n) => `You have practised ${n} days in a row.`,
    empty: 'It is quiet here.',
    cheer: 'Send warmth',
    composer: 'Share something with the circle…',
    intention: 'Arrive. Breathe. Move with kindness.',
  },
  coach: {
    greeting: (n) => `${n}, here is your plan`,
    start: 'Start session',
    logSet: 'Log set',
    rest: 'Rest',
    skip: 'Skip rest',
    finish: 'Save session',
    doneTitle: 'Session logged',
    doneBody: 'Volume and records updated.',
    pickWorkout: 'Select a session',
    streak: (n) => `${n} consecutive training days`,
    empty: 'No entries.',
    cheer: 'Respect',
    composer: 'Post an update…',
    intention: 'Consistency beats intensity.',
  },
  friendly: {
    greeting: (n) => `Hey ${n}!`,
    start: "Let's move",
    logSet: 'Got it',
    rest: 'Quick break',
    skip: 'Next',
    finish: 'All done',
    doneTitle: 'Nice one!',
    doneBody: 'Your crew will love this.',
    pickWorkout: 'What are we doing today?',
    streak: (n) => `${n} days in a row, nice!`,
    empty: 'Say hi to get things going.',
    cheer: 'High five',
    composer: 'Say something nice…',
    intention: 'Small steps, big smiles.',
  },
};

/**
 * The gym type sets the nouns; the tone keeps its voice. A calm big gym says
 * "Begin workout", not "Begin practice"; a CrossFit box starts "the WOD"
 * whatever its tone. Only words that would be wrong for the type change.
 */
const PROFILE_COPY: Record<string, (tone: string) => Partial<Copy>> = {
  yoga: (tone) => ({
    start: tone === 'hype' ? 'Start flowing' : tone === 'calm' ? 'Begin practice' : 'Start practice',
    pickWorkout: 'Choose a practice',
    finish: 'Close practice',
    streak: (n) => (tone === 'calm' ? `You have practised ${n} days in a row.` : `${n} days of practice in a row`),
    today: "Today's practice",
    library: 'Practices',
    totals: (s, h) => `${s} practices, ${h} hours on the mat.`,
    sessionNote: (m) => `${m} minutes of practice.`,
  }),
  crossfit: (tone) => ({
    start: tone === 'calm' ? 'Begin the WOD' : 'Start the WOD',
    pickWorkout: 'Pick a WOD',
    finish: 'Log score',
    doneTitle: tone === 'calm' ? 'Score logged' : COPY[tone]?.doneTitle ?? 'Score logged',
    doneBody: 'Your score is on the whiteboard.',
    streak: (n) => `${n} WOD days in a row`,
    composer: 'Post your score…',
    today: "Today's WOD",
    library: 'WODs',
    totals: (s, h) => `${s} WODs, ${h} hours in the box.`,
  }),
  pt: () => ({
    pickWorkout: "Your coach's plan",
    today: "Today's session",
    library: 'Your plan',
    totals: (s, h) => `${s} coached sessions, ${h} hours.`,
    doneBody: 'Your coach sees this session and your notes.',
  }),
  bigbox: (tone) => ({
    ...(tone === 'calm'
      ? { start: 'Begin workout', finish: 'Finish workout', pickWorkout: 'Choose a workout', streak: (n: number) => `You have trained ${n} days in a row.`, intention: 'Steady effort, every visit.', composer: 'Share something with the gym…' }
      : {}),
  }),
  boutique: (tone) => ({
    ...(tone === 'calm' ? { start: 'Begin workout', finish: 'Finish workout', pickWorkout: 'Choose a workout', streak: (n: number) => `${n} days in a row. See you in class.`, intention: 'See you in class.' } : {}),
  }),
};

export const copyFor = (tone: string, profile?: string | null): Copy => {
  const base = { ...NOUNS, ...(COPY[tone] ?? COPY.coach!) };
  const patch = profile ? PROFILE_COPY[profile]?.(tone) : undefined;
  return patch ? { ...base, ...patch } : base;
};
export type { Copy };

/** The app context with the fitness words in it (AppRuntime puts them there). */
export const useFitnessApp = (): AppContextValue & { copy: Copy } => {
  const app = useApp();
  if (!app.copy) throw new Error('useFitnessApp must be used inside the fitness AppRuntime');
  return app as AppContextValue & { copy: Copy };
};
