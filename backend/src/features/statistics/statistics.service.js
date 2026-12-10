import { AppError } from "../../middleware/error_handler.js";
import {
  addDaysToIsoDate,
  parseIsoDate,
  todayInTimezone,
} from "../../utils/cairo_time.js";

function parseRange(query, timeZone) {
  const today = todayInTimezone(timeZone);
  const from = query?.from ?? addDaysToIsoDate(today, -29);
  const to = query?.to ?? today;

  parseIsoDate(from);
  parseIsoDate(to);
  if (from > to) {
    throw new AppError(400, "from must be on or before to.");
  }
  return { from, to };
}

export function createStatisticsService({ repo, timeZone }) {
  return {
    async getDashboard(query) {
      const { from, to } = parseRange(query, timeZone);
      const range = { from, to, timeZone };

      const [perDay, perDepartment, noShows, patients] = await Promise.all([
        repo.appointmentsPerDay(range),
        repo.appointmentsPerDepartment(range),
        repo.noShows(range),
        repo.patientCount(),
      ]);

      return {
        range: { from, to, timezone: timeZone },
        appointments_per_day: perDay.map((row) => ({
          date: row.date,
          count: Number(row.count),
        })),
        appointments_per_department: perDepartment.map((row) => ({
          department_id: Number(row.department_id),
          department_code: row.department_code,
          department_name: row.department_name,
          count: Number(row.count),
        })),
        no_shows: Number(noShows.count),
        patient_count: Number(patients.count),
      };
    },
  };
}
