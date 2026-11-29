import { type Habit } from '@/habits/Habit';

import { campEvent, habitEvent, taskEvent } from '../calendarEvents';

const TOKYO = 'Asia/Tokyo';
const tokyo = (day: string, time: string) => new Date(`${day}T${time}:00+09:00`);
// Wednesday 1 July 2026, 10:10 in Tokyo.
const NOW = tokyo('2026-07-01', '10:10');
const at = { now: NOW, timeZone: TOKYO };

const READ: Habit = {
  id: 'read',
  title: 'Read',
  minutes: 20,
  remindAt: '19:00',
  shared: false,
  timesPerWeek: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
};

describe('habitEvent', () => {
  test("repeats daily from today, at the reminder time, for the habit's length", () => {
    expect(habitEvent(READ, at)).toEqual({
      title: 'Read',
      start: tokyo('2026-07-01', '19:00'),
      end: tokyo('2026-07-01', '19:20'),
      timeZone: TOKYO,
      notes: 'Added from Belay',
      repeatsDaily: true,
    });
  });

  test("starts tomorrow once today's time has passed", () => {
    const event = habitEvent({ ...READ, remindAt: '07:00' }, at);

    expect(event.start).toEqual(tokyo('2026-07-02', '07:00'));
  });

  test('a habit of any length blocks 30 minutes', () => {
    const event = habitEvent({ ...READ, minutes: null }, at);

    expect(event.end).toEqual(tokyo('2026-07-01', '19:30'));
  });

  test('a habit for some days a week is one event, not a daily one', () => {
    expect(habitEvent({ ...READ, timesPerWeek: 3 }, at).repeatsDaily).toBe(false);
  });
});

describe('taskEvent', () => {
  test('is at noon on the due date, for 30 minutes', () => {
    const event = taskEvent({ title: 'Buy paint', dueDate: '2026-07-03' }, at);

    expect(event).toMatchObject({
      title: 'Buy paint',
      start: tokyo('2026-07-03', '12:00'),
      end: tokyo('2026-07-03', '12:30'),
      repeatsDaily: false,
    });
  });

  test('without a due date, it is noon today', () => {
    expect(taskEvent({ title: 'Buy paint', dueDate: null }, at).start).toEqual(
      tokyo('2026-07-01', '12:00'),
    );
  });

  test('an overdue to-do is noon today', () => {
    expect(taskEvent({ title: 'Buy paint', dueDate: '2026-06-20' }, at).start).toEqual(
      tokyo('2026-07-01', '12:00'),
    );
  });

  test('once noon has passed on the day, it is noon tomorrow', () => {
    const afternoon = { now: tokyo('2026-07-01', '12:00'), timeZone: TOKYO };

    expect(taskEvent({ title: 'Buy paint', dueDate: '2026-07-01' }, afternoon).start).toEqual(
      tokyo('2026-07-02', '12:00'),
    );
  });
});

describe('campEvent', () => {
  test('blocks 45 minutes at 6pm, named for the camp and its goal', () => {
    expect(campEvent({ title: 'Pick dates' }, { title: 'Plan the trip' }, at)).toEqual({
      title: 'Pick dates',
      start: tokyo('2026-07-01', '18:00'),
      end: tokyo('2026-07-01', '18:45'),
      timeZone: TOKYO,
      notes: 'A camp on “Plan the trip”. Added from Belay',
      repeatsDaily: false,
    });
  });

  test('once 6pm has passed, it is 6pm tomorrow', () => {
    const evening = { now: tokyo('2026-07-01', '18:30'), timeZone: TOKYO };

    expect(campEvent({ title: 'Pick dates' }, { title: 'Plan the trip' }, evening).start).toEqual(
      tokyo('2026-07-02', '18:00'),
    );
  });

  test("is 6pm on the owner's clock, not the phone's", () => {
    // 6pm in Kathmandu (5:45 ahead of UTC) is 12:15 UTC.
    const kathmandu = { now: new Date('2026-07-01T04:20:00Z'), timeZone: 'Asia/Kathmandu' };

    expect(campEvent({ title: 'x' }, { title: 'y' }, kathmandu).start).toEqual(
      new Date('2026-07-01T12:15:00Z'),
    );
  });
});
