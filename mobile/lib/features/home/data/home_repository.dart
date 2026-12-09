import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';
import 'package:hms_mobile/features/home/data/home_summary.dart';
import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';

/// The three reads behind the home screen, started together so the screen
/// waits for one round trip instead of three.
class HomeRepository {
  const new(this._profiles, this._appointments);

  final ProfileRepository _profiles;
  final AppointmentsRepository _appointments;

  Future<HomeSummary> fetchHome() async {
    // `Future.wait` reports the first failure as itself, so the screen shows
    // the API's message instead of a wrapper error.
    final results = await Future.wait<Object?>([
      _profiles.fetchProfile(),
      _appointments.fetchQueueTicket(),
      _appointments.fetchUpcomingAppointments(),
    ]);
    final profile = results[0]! as PatientProfile;
    final appointments = results[2]! as List<Appointment>;
    return (
      patientName: profile.name,
      queueTicket: results[1] as QueueTicket?,
      upcomingAppointment: appointments.isEmpty ? null : appointments.first,
    );
  }
}
