import { type Task } from '../Task';
import { dueDateOptions, dueLabel, tasksForToday } from '../todayTasks';

let nextId = 1;
function task(overrides: Partial<Task>): Task {
  return {
    id: `t${nextId++}`,
    title: 'A task',
    dueDate: null,
    shared: false,
    doneAt: null,
    createdAt: new Date('2026-03-01T00:00:00Z'),
    ...overrides,
  };
}

describe('tasksForToday', () => {
  const now = new Date('2026-03-10T22:30:00Z'); // 11 March in Auckland

  test('lists open tasks by due date, undated last, then by when they were added', () => {
    const undated = task({ title: 'undated' });
    const later = task({ title: 'later', dueDate: '2026-03-14' });
    const soonOld = task({
      title: 'soon, older',
      dueDate: '2026-03-12',
      createdAt: new Date('2026-03-01'),
    });
    const soonNew = task({
      title: 'soon, newer',
      dueDate: '2026-03-12',
      createdAt: new Date('2026-03-05'),
    });

    const { open } = tasksForToday([undated, later, soonNew, soonOld], now, 'UTC');

    expect(open.map((t) => t.title)).toEqual(['soon, older', 'soon, newer', 'later', 'undated']);
  });

  test("keeps tasks checked off today, in the owner's time zone, and drops older ones", () => {
    // Auckland is UTC+13: 12:00 UTC is 01:00 on 11 March there, 10:00 UTC is 23:00 on 10 March.
    const doneThisMorningInAuckland = task({ doneAt: new Date('2026-03-10T12:00:00Z') });
    const doneYesterdayInAuckland = task({ doneAt: new Date('2026-03-10T10:00:00Z') });

    const { done } = tasksForToday(
      [doneThisMorningInAuckland, doneYesterdayInAuckland],
      now,
      'Pacific/Auckland',
    );

    expect(done).toEqual([doneThisMorningInAuckland]);
  });
});

describe('dueLabel', () => {
  const today = '2026-03-10'; // a Tuesday

  test.each([
    ['2026-03-10', 'Due today'],
    ['2026-03-11', 'Due tomorrow'],
    ['2026-03-13', 'Due Fri'],
    ['2026-03-16', 'Due Mon'],
    ['2026-03-17', 'Due Mar 17'],
    ['2026-03-09', 'Was due yesterday'],
    ['2026-03-01', 'Was due Mar 1'],
  ])('%s reads "%s"', (dueDate, label) => {
    expect(dueLabel(dueDate, today)).toBe(label);
  });

  test('a task with no due date has no label', () => {
    expect(dueLabel(null, today)).toBeNull();
  });
});

describe('dueDateOptions', () => {
  test('on a weekday offers no date, today, tomorrow, this weekend and next week', () => {
    expect(dueDateOptions('2026-03-10')).toEqual([
      { label: 'No date', value: null },
      { label: 'Today', value: '2026-03-10' },
      { label: 'Tomorrow', value: '2026-03-11' },
      { label: 'This weekend', value: '2026-03-14' },
      { label: 'Next week', value: '2026-03-16' },
    ]);
  });

  test('leaves out this weekend once it is tomorrow or already here', () => {
    for (const today of ['2026-03-13', '2026-03-14', '2026-03-15']) {
      expect(dueDateOptions(today).map((option) => option.label)).not.toContain('This weekend');
    }
  });

  test('leaves out next week when tomorrow is already Monday', () => {
    expect(dueDateOptions('2026-03-15').map((option) => option.label)).toEqual([
      'No date',
      'Today',
      'Tomorrow',
    ]);
  });
});
