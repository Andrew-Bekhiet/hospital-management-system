abstract final class AppRoutes {
  static const login = '/login';
  static const register = '/register';
  static const resetPassword = '/reset-password';
  static const home = '/home';
  static const appointments = '/appointments';
  static const browse = '/browse';

  /// The bottom bar order, so a screen can tell whether its tab is on screen.
  static const homeTab = 0;
  static const appointmentsTab = 1;
  static const browseTab = 2;
  static const moreTab = 3;

  static const departmentsSegment = 'departments';
  static const doctorsSegment = 'doctors';
  static const departments = '$browse/$departmentsSegment';
  static const doctors = '$browse/$doctorsSegment';
  static const bookSegment = 'book';

  /// One department's doctors, e.g. `/browse/departments/3`.
  static String departmentRoute(int departmentId) =>
      '$departments/$departmentId';

  /// One doctor's page, e.g. `/browse/doctors/7`.
  static String doctorRoute(int doctorId) => '$doctors/$doctorId';

  /// The booking calendar of one doctor.
  static String bookAppointmentRoute(int doctorId) =>
      '${doctorRoute(doctorId)}/$bookSegment';

  /// Moves one upcoming appointment to another free slot.
  static String rescheduleRoute(int appointmentId) =>
      '$appointments/$appointmentId/reschedule';
  static const more = '/more';
  static const records = '/records';
  static const notifications = '/notifications';
  static const profile = '/profile';
  static const help = '/help';
  static const chat = '/chat';
  static const editProfileSegment = 'edit';
  static const editProfile = '$profile/$editProfileSegment';

  static const Set<String> loggedOutRoutes = {login, register, resetPassword};
}
