import { dateOf, dayFrom, INBOX, makeTask, type Task, type TodoState } from './model';

/**
 * Demo data, built relative to today so it always looks lived in: a few things
 * overdue, a full today, a week ahead and two weeks of finished tasks for the stats.
 */
export const seedState = (today: string = dayFrom(0)): TodoState => {
  const base = dateOf(today);
  const day = (n: number) => dayFrom(n, base);
  let created = Date.now() - 1_000_000;
  const t = (fields: Partial<Task> & { title: string }): Task => {
    created += 1000;
    return makeTask({ createdAt: created, ...fields });
  };
  const finished = (title: string, n: number, listId = INBOX): Task => t({ title, listId, due: day(n), done: true, doneOn: day(n) });

  const tasks: Task[] = [
    t({ title: 'Call the dentist', due: day(-1), priority: 'high', tags: ['health'], notes: 'Ask about the Thursday slot.' }),
    t({ title: 'Send the invoice to Mara', listId: 'work', due: day(0), priority: 'high', tags: ['money'] }),
    t({
      title: 'Plan the team offsite',
      listId: 'work',
      due: day(0),
      priority: 'medium',
      tags: ['team'],
      notes: 'Somewhere with good coffee and a big table.',
      subtasks: [
        { id: 's1', title: 'Pick two dates', done: true },
        { id: 's2', title: 'Find a venue', done: false },
        { id: 's3', title: 'Share the agenda', done: false },
      ],
    }),
    t({ title: 'Water the plants', listId: 'home', due: day(0), priority: 'low' }),
    t({ title: 'Buy oat milk', listId: 'shopping', due: day(0), tags: ['errand'] }),
    t({ title: 'Book flights to Lisbon', listId: 'trip', due: day(1), priority: 'medium', tags: ['travel'] }),
    t({ title: 'Review the design notes', listId: 'work', due: day(2), tags: ['team'] }),
    t({ title: 'Fix the bike light', listId: 'home', due: day(3), priority: 'low', tags: ['errand'] }),
    t({ title: 'Renew the passport', listId: 'trip', due: day(5), priority: 'high', tags: ['travel'] }),
    t({ title: 'Read one chapter', due: day(6), tags: ['me'] }),
    t({ title: 'Try the new pasta recipe', listId: 'home', tags: ['me'] }),
    t({ title: 'Sort old photos', notes: 'Start with 2019.' }),
    // Finished, for the streak and the charts.
    finished('Pay the rent', 0, 'home'),
    finished('Reply to Sam', 0, 'work'),
    finished('Stretch for ten minutes', -1),
    finished('Clean the fridge', -1, 'home'),
    finished('Prepare the slides', -2, 'work'),
    finished('Pick up the parcel', -3, 'shopping'),
    finished('Call grandma', -3),
    finished('Update the budget', -4),
    finished('Team one-to-ones', -5, 'work'),
    finished('Laundry', -7, 'home'),
    finished('Order printer ink', -8, 'shopping'),
    finished('Quarterly report', -9, 'work'),
    finished('Dentist forms', -11),
  ];

  return {
    lists: [
      { id: INBOX, name: 'Inbox', color: 'muted', icon: 'inbox' },
      { id: 'work', name: 'Work', color: 'accent', icon: 'work' },
      { id: 'home', name: 'Home', color: 'series1', icon: 'home' },
      { id: 'shopping', name: 'Shopping', color: 'success', icon: 'cart' },
      { id: 'trip', name: 'Lisbon trip', color: 'series2', icon: 'plane' },
    ],
    tasks,
    settings: { reminders: true, remindAt: 'morning', defaultList: INBOX, dailyGoal: 5, showDone: true },
  };
};
