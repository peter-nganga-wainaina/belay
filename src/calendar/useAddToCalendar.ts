import { useMutation } from '@tanstack/react-query';

import { useServices } from '@/services/ServicesContext';

import { type CalendarEvent } from './calendarEvents';

/** Opens the phone's "New event" form; `didFail` says the last one couldn't open. */
export function useAddToCalendar() {
  const { calendar } = useServices();
  const mutation = useMutation({
    mutationFn: (event: CalendarEvent) => calendar.addEvent(event),
    onError: (error) => console.warn('Could not open the calendar', error),
  });
  return { isAvailable: calendar.isAvailable, add: mutation.mutate, didFail: mutation.isError };
}
