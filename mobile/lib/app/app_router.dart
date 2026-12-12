import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/app/home_shell.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/ui/appointments_page.dart';
import 'package:hms_mobile/features/appointments/ui/appointments_scope.dart';
import 'package:hms_mobile/features/appointments/ui/reschedule_page.dart';
import 'package:hms_mobile/features/appointments/ui/reschedule_scope.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/auth/ui/reset_password_page.dart';
import 'package:hms_mobile/features/browse/ui/book_appointment_page.dart';
import 'package:hms_mobile/features/browse/ui/booking_scope.dart';
import 'package:hms_mobile/features/browse/ui/browse_page.dart';
import 'package:hms_mobile/features/browse/ui/departments_page.dart';
import 'package:hms_mobile/features/browse/ui/departments_scope.dart';
import 'package:hms_mobile/features/browse/ui/doctor_detail_page.dart';
import 'package:hms_mobile/features/browse/ui/doctor_detail_scope.dart';
import 'package:hms_mobile/features/browse/ui/doctors_page.dart';
import 'package:hms_mobile/features/browse/ui/doctors_scope.dart';
import 'package:hms_mobile/features/chat/ui/chat_page.dart';
import 'package:hms_mobile/features/chat/ui/chat_scope.dart';
import 'package:hms_mobile/features/health_records/ui/health_records_page.dart';
import 'package:hms_mobile/features/health_records/ui/health_records_scope.dart';
import 'package:hms_mobile/features/help/ui/help_page.dart';
import 'package:hms_mobile/features/home/ui/home_page.dart';
import 'package:hms_mobile/features/home/ui/home_scope.dart';
import 'package:hms_mobile/features/more/ui/more_page.dart';
import 'package:hms_mobile/features/notifications/ui/notifications_page.dart';
import 'package:hms_mobile/features/notifications/ui/notifications_scope.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_scope.dart';

GoRouter createAppRouter(Session session) => GoRouter(
  initialLocation: AppRoutes.home,
  refreshListenable: session,
  redirect: (context, state) {
    final isLoggedOutRoute = AppRoutes.loggedOutRoutes.contains(
      state.matchedLocation,
    );
    if (!session.isLoggedIn && !isLoggedOutRoute) return AppRoutes.login;
    if (session.isLoggedIn && isLoggedOutRoute) return AppRoutes.home;
    return null;
  },
  routes: [
    GoRoute(path: AppRoutes.login, builder: (_, _) => const LoginPage()),
    GoRoute(path: AppRoutes.register, builder: (_, _) => const RegisterPage()),
    GoRoute(
      path: AppRoutes.resetPassword,
      builder: (_, _) => const ResetPasswordPage(),
    ),
    GoRoute(path: AppRoutes.help, builder: (_, _) => const HelpPage()),
    GoRoute(
      path: AppRoutes.chat,
      builder: (_, _) => const ChatScope(child: ChatPage()),
    ),
    GoRoute(
      path: AppRoutes.records,
      builder: (_, _) => const HealthRecordsScope(child: HealthRecordsPage()),
    ),
    GoRoute(
      path: AppRoutes.notifications,
      builder: (_, _) => const NotificationsScope(child: NotificationsPage()),
    ),
    ShellRoute(
      builder: (_, _, child) => ProfileScope(child: child),
      routes: [
        GoRoute(
          path: AppRoutes.profile,
          builder: (_, _) => const ProfilePage(),
          routes: [
            GoRoute(
              path: AppRoutes.editProfileSegment,
              builder: (_, _) => const EditProfilePage(),
            ),
          ],
        ),
      ],
    ),
    StatefulShellRoute.indexedStack(
      builder: (_, _, navigationShell) =>
          HomeShell(navigationShell: navigationShell),
      branches: [
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: AppRoutes.home,
              builder: (_, _) => const HomeScope(child: HomePage()),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: AppRoutes.appointments,
              builder: (_, _) =>
                  const AppointmentsScope(child: AppointmentsPage()),
              routes: [
                GoRoute(
                  path: ':appointmentId/reschedule',
                  builder: (_, state) {
                    final extra = state.extra;
                    return RescheduleScope(
                      appointment: extra is Appointment ? extra : null,
                      child: const ReschedulePage(),
                    );
                  },
                ),
              ],
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: AppRoutes.browse,
              builder: (_, _) => const BrowsePage(),
              routes: [
                GoRoute(
                  path: AppRoutes.departmentsSegment,
                  builder: (_, _) =>
                      const DepartmentsScope(child: DepartmentsPage()),
                  routes: [
                    GoRoute(
                      path: ':departmentId',
                      builder: (_, state) => DoctorsScope(
                        departmentId: int.tryParse(
                          state.pathParameters['departmentId'] ?? '',
                        ),
                        child: const DoctorsPage(),
                      ),
                    ),
                  ],
                ),
                GoRoute(
                  path: AppRoutes.doctorsSegment,
                  builder: (_, _) => const DoctorsScope(child: DoctorsPage()),
                  routes: [
                    GoRoute(
                      path: ':doctorId',
                      builder: (_, state) => DoctorDetailScope(
                        doctorId:
                            int.tryParse(
                              state.pathParameters['doctorId'] ?? '',
                            ) ??
                            0,
                        child: const DoctorDetailPage(),
                      ),
                      routes: [
                        GoRoute(
                          path: AppRoutes.bookSegment,
                          builder: (_, state) => BookingScope(
                            doctorId:
                                int.tryParse(
                                  state.pathParameters['doctorId'] ?? '',
                                ) ??
                                0,
                            child: const BookAppointmentPage(),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(path: AppRoutes.more, builder: (_, _) => const MorePage()),
          ],
        ),
      ],
    ),
  ],
);
