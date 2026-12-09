import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';

/// Everything the home screen shows, loaded in one go.
typedef HomeSummary = ({
  String patientName,
  QueueTicket? queueTicket,
  Appointment? upcomingAppointment,
});
