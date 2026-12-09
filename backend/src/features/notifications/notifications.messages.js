import { DEFAULT_TIMEZONE } from "../../utils/cairo_time.js";

const formatterCache = new Map();

function formatterFor(timeZone) {
  let formatter = formatterCache.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    formatterCache.set(timeZone, formatter);
  }
  return formatter;
}

export function formatAppointmentTime(value, timeZone = DEFAULT_TIMEZONE) {
  return formatterFor(timeZone).format(new Date(value));
}

export function appointmentNotification(action, appointment, timeZone) {
  const doctor = appointment.doctor_name;
  const when = formatAppointmentTime(appointment.starts_at, timeZone);
  const messages = {
    booked: {
      title: "Appointment booked",
      body: `Your appointment with ${doctor} is booked for ${when}.`,
    },
    rescheduled: {
      title: "Appointment rescheduled",
      body: `Your appointment with ${doctor} has been moved to ${when}.`,
    },
    cancelled: {
      title: "Appointment cancelled",
      body: `Your appointment with ${doctor} on ${when} has been cancelled.`,
    },
  };
  return {
    type: "booking",
    userId: Number(appointment.patient_user_id),
    ...messages[action],
  };
}

export function labResultNotification(order) {
  return {
    type: "lab_result",
    userId: Number(order.patient_user_id),
    title: "Lab result released",
    body: `Your ${order.lab_test_name} result is ready to view.`,
  };
}
