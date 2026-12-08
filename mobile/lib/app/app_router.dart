import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/app/home_shell.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/auth/ui/reset_password_page.dart';
import 'package:hms_mobile/features/health_records/ui/health_records_page.dart';
import 'package:hms_mobile/features/health_records/ui/health_records_scope.dart';
import 'package:hms_mobile/features/help/ui/help_page.dart';
import 'package:hms_mobile/features/notifications/ui/notifications_page.dart';
import 'package:hms_mobile/features/notifications/ui/notifications_scope.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_scope.dart';

GoRouter createAppRouter(Session session) => GoRouter(
  initialLocation: AppRoutes.records,
  refreshListenable: session,
  redirect: (context, state) {
    final isLoggedOutRoute = AppRoutes.loggedOutRoutes.contains(
      state.matchedLocation,
    );
    if (!session.isLoggedIn && !isLoggedOutRoute) return AppRoutes.login;
    if (session.isLoggedIn && isLoggedOutRoute) return AppRoutes.records;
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
    StatefulShellRoute.indexedStack(
      builder: (_, _, navigationShell) =>
          HomeShell(navigationShell: navigationShell),
      branches: [
        StatefulShellBranch(
          routes: [
            ShellRoute(
              builder: (_, _, child) => HealthRecordsScope(child: child),
              routes: [
                GoRoute(
                  path: AppRoutes.records,
                  builder: (_, _) => const HealthRecordsPage(),
                ),
              ],
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
            ShellRoute(
              builder: (_, _, child) => NotificationsScope(child: child),
              routes: [
                GoRoute(
                  path: AppRoutes.notifications,
                  builder: (_, _) => const NotificationsPage(),
                ),
              ],
            ),
          ],
        ),
        StatefulShellBranch(
          routes: [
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
          ],
        ),
      ],
    ),
  ],
);
