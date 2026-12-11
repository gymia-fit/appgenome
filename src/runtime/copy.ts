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
};

const COPY: Record<string, Copy> = {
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

export const copyFor = (tone: string): Copy => COPY[tone] ?? COPY.coach!;
export type { Copy };
