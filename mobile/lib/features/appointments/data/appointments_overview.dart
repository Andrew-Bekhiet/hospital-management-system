import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';

/// Everything the appointments screen shows, loaded in one go.
typedef AppointmentsOverview = ({
  List<Appointment> upcoming,
  QueueTicket? queueTicket,
});
