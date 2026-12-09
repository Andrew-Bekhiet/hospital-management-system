import { AppError } from "../../middleware/error_handler.js";
import {
  getLocalDateParts,
  localDateTimeToUtc,
} from "../../utils/cairo_time.js";

export function generateScheduleSlots({ schedule, dateStr, booked, timeZone }) {
  const windowStart = localDateTimeToUtc(
    dateStr,
    schedule.start_time,
    timeZone,
  );
  const windowEnd = localDateTimeToUtc(dateStr, schedule.end_time, timeZone);
  const slotMs = Number(schedule.slot_minutes) * 60_000;
  const slots = [];

  for (
    let cursor = windowStart.getTime();
    cursor + slotMs <= windowEnd.getTime();
    cursor += slotMs
  ) {
    const slotStart = new Date(cursor);
    const slotEnd = new Date(cursor + slotMs);
    const overlaps = booked.some(
      (b) =>
        new Date(b.starts_at).getTime() < slotEnd.getTime() &&
        new Date(b.ends_at).getTime() > slotStart.getTime(),
    );
    if (!overlaps) {
      slots.push({
        starts_at: slotStart.toISOString(),
        ends_at: slotEnd.toISOString(),
        slot_minutes: Number(schedule.slot_minutes),
      });
    }
  }
  return slots;
}

export async function resolveValidSlotEnd(
  { repo, doctorId, startsAt, timeZone },
  client,
) {
  const local = getLocalDateParts(startsAt, timeZone);
  const schedules = await repo.findActiveSchedulesForDay(
    { doctorId, dayOfWeek: local.isoWeekday, date: local.dateString },
    client,
  );
  for (const schedule of schedules) {
    const windowStart = localDateTimeToUtc(
      local.dateString,
      schedule.start_time,
      timeZone,
    );
    const windowEnd = localDateTimeToUtc(
      local.dateString,
      schedule.end_time,
      timeZone,
    );
    const slotMs = Number(schedule.slot_minutes) * 60_000;
    const offsetMs = startsAt.getTime() - windowStart.getTime();
    const endsAt = new Date(startsAt.getTime() + slotMs);
    if (
      offsetMs >= 0 &&
      offsetMs % slotMs === 0 &&
      endsAt.getTime() <= windowEnd.getTime()
    ) {
      return endsAt;
    }
  }
  throw new AppError(
    422,
    "Requested time does not match an available doctor schedule slot.",
  );
}
