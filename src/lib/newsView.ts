// Which briefing the dashboard opens on. India from 8:30 am to 4 pm IST (pre-open at 9:00, trading 9:15 to 3:30,
// closing reports by 4), World the rest of the day. Always Indian time, whatever the device's clock is set to.

export type NewsView = 'india' | 'world';

const IST_OFFSET_MIN = 5 * 60 + 30;
const DAY_MIN = 24 * 60;
export const INDIA_FROM_MIN = 8 * 60 + 30;
export const INDIA_UNTIL_MIN = 16 * 60;

/** Minutes since midnight in India. */
const istMinutes = (at: number) => (((Math.floor(at / 60_000) + IST_OFFSET_MIN) % DAY_MIN) + DAY_MIN) % DAY_MIN;

export function defaultNewsView(at: number): NewsView {
  const minutes = istMinutes(at);
  return minutes >= INDIA_FROM_MIN && minutes < INDIA_UNTIL_MIN ? 'india' : 'world';
}

/** The next 8:30 am or 4 pm IST after this moment, as a timestamp. */
export function nextSwitchAt(at: number): number {
  const minutes = istMinutes(at);
  const waitMin = minutes < INDIA_FROM_MIN ? INDIA_FROM_MIN - minutes
    : minutes < INDIA_UNTIL_MIN ? INDIA_UNTIL_MIN - minutes
      : DAY_MIN - minutes + INDIA_FROM_MIN;
  return (Math.floor(at / 60_000) + waitMin) * 60_000;
}

/** A view the person picked holds until the next switch time, then the time of day decides again. */
export interface PickedView { view: NewsView; until: number }

export function newsViewFor(at: number, picked: PickedView | null): NewsView {
  return picked && picked.until > at && (picked.view === 'india' || picked.view === 'world') ? picked.view : defaultNewsView(at);
}

export const pickView = (view: NewsView, at: number): PickedView => ({ view, until: nextSwitchAt(at) });
