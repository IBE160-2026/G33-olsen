const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/;
const weekPattern = /^(\d{4})-W(\d{2})$/;

export const parseDateOnly = (value: string | undefined): Date | undefined => {
  if (!value) return undefined;
  const match = datePattern.exec(value);
  if (!match) return undefined;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? date : undefined;
};

const toDateString = (date: Date): string | undefined => Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : undefined;

export const isoWeekBounds = (week: string): { start: Date; end: Date } | undefined => {
  const match = weekPattern.exec(week);
  if (!match) return undefined;
  const year = Number(match[1]);
  const number = Number(match[2]);
  if (number < 1 || number > 53) return undefined;
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() || 7) - 1) + (number - 1) * 7);
  const checkThursday = new Date(monday);
  checkThursday.setUTCDate(monday.getUTCDate() + 3);
  const checkYear = checkThursday.getUTCFullYear();
  if (checkYear !== year) return undefined;
  const end = new Date(monday);
  end.setUTCDate(monday.getUTCDate() + 6);
  return { start: monday, end };
};

export const isInIsoWeek = (value: string, week: string): boolean => {
  const date = parseDateOnly(value);
  const bounds = isoWeekBounds(week);
  return Boolean(date && bounds && date >= bounds.start && date <= bounds.end);
};

export const subtractCalendarDays = (value: string, days: number): string | undefined => {
  const date = parseDateOnly(value);
  if (!date) return undefined;
  date.setUTCDate(date.getUTCDate() - days);
  return toDateString(date);
};

export const calendarDayDifference = (later: string, earlier: string): number | undefined => {
  const laterDate = parseDateOnly(later);
  const earlierDate = parseDateOnly(earlier);
  return laterDate && earlierDate ? Math.round((laterDate.getTime() - earlierDate.getTime()) / 86_400_000) : undefined;
};
