import { AppError } from "../middleware/error_handler.js";

export const DEFAULT_TIMEZONE = "Africa/Cairo";

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_PATTERN = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;

function createPartsFormatter(timeZone) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
}

function formatPartsMap(date, timeZone) {
  const parts = createPartsFormatter(timeZone).formatToParts(date);
  const map = {};
  for (const part of parts) {
    if (part.type !== "literal") map[part.type] = Number(part.value);
  }
  return map;
}

export function parseIsoDate(dateStr) {
  const match = DATE_PATTERN.exec(dateStr ?? "");
  if (!match) {
    throw new AppError(400, "Date must be in YYYY-MM-DD format.");
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    throw new AppError(400, `Invalid calendar date: ${dateStr}.`);
  }
  return { year, month, day };
}

export function parseTimeString(timeStr) {
  const match = TIME_PATTERN.exec(timeStr ?? "");
  if (!match) {
    throw new AppError(400, "Time must be in HH:MM or HH:MM:SS format.");
  }
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = Number(match[3] ?? 0);
  if (hour > 23 || minute > 59 || second > 59) {
    throw new AppError(400, `Invalid time value: ${timeStr}.`);
  }
  return { hour, minute, second };
}

export function isoWeekdayOfDate(dateStr) {
  const { year, month, day } = parseIsoDate(dateStr);
  const dayIndex = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return dayIndex === 0 ? 7 : dayIndex;
}

export function addDaysToIsoDate(dateStr, days) {
  const { year, month, day } = parseIsoDate(dateStr);
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return shifted.toISOString().slice(0, 10);
}

export function getWeekBounds(dateStr) {
  const weekday = isoWeekdayOfDate(dateStr);
  const startDate = addDaysToIsoDate(dateStr, 1 - weekday);
  const endDate = addDaysToIsoDate(startDate, 6);
  return { startDate, endDate };
}

export function localDateTimeToUtc(
  dateStr,
  timeStr,
  timeZone = DEFAULT_TIMEZONE,
) {
  const { year, month, day } = parseIsoDate(dateStr);
  const { hour, minute, second } = parseTimeString(timeStr);
  const targetUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);

  let guessMs = targetUtcMs;
  for (let pass = 0; pass < 2; pass += 1) {
    const parts = formatPartsMap(new Date(guessMs), timeZone);
    const renderedMs = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second,
    );
    guessMs += targetUtcMs - renderedMs;
  }

  return new Date(guessMs);
}

export function getLocalDateParts(date, timeZone = DEFAULT_TIMEZONE) {
  const parts = formatPartsMap(date, timeZone);
  const dateString = [
    String(parts.year).padStart(4, "0"),
    String(parts.month).padStart(2, "0"),
    String(parts.day).padStart(2, "0"),
  ].join("-");
  const timeString = [
    String(parts.hour).padStart(2, "0"),
    String(parts.minute).padStart(2, "0"),
    String(parts.second).padStart(2, "0"),
  ].join(":");

  return {
    ...parts,
    dateString,
    timeString,
    isoWeekday: isoWeekdayOfDate(dateString),
  };
}

export function todayInTimezone(timeZone = DEFAULT_TIMEZONE, now = new Date()) {
  return getLocalDateParts(now, timeZone).dateString;
}

export function getDayRangeUtc(dateStr, timeZone = DEFAULT_TIMEZONE) {
  const nextDate = addDaysToIsoDate(dateStr, 1);
  return {
    startUtc: localDateTimeToUtc(dateStr, "00:00:00", timeZone),
    endUtc: localDateTimeToUtc(nextDate, "00:00:00", timeZone),
  };
}
