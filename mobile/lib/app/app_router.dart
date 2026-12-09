import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/app/home_shell.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/appointments/ui/appointments_page.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/auth/ui/reset_password_page.dart';
import 'package:hms_mobile/features/chat/ui/chat_page.dart';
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
import 'package:hms_mobile/features/search/ui/search_page.dart';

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
    GoRoute(path: AppRoutes.chat, builder: (_, _) => const ChatPage()),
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
              builder: (_, _) => const AppointmentsPage(),
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            GoRoute(
              path: AppRoutes.search,
              builder: (_, _) => const SearchPage(),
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
