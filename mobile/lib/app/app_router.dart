import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/auth/ui/reset_password_page.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_scope.dart';

GoRouter createAppRouter(Session session) => GoRouter(
  initialLocation: AppRoutes.profile,
  refreshListenable: session,
  redirect: (context, state) {
    final isLoggedOutRoute = AppRoutes.loggedOutRoutes.contains(
      state.matchedLocation,
    );
    if (!session.isLoggedIn && !isLoggedOutRoute) return AppRoutes.login;
    if (session.isLoggedIn && isLoggedOutRoute) return AppRoutes.profile;
    return null;
  },
  routes: [
    GoRoute(path: AppRoutes.login, builder: (_, _) => const LoginPage()),
    GoRoute(path: AppRoutes.register, builder: (_, _) => const RegisterPage()),
    GoRoute(
      path: AppRoutes.resetPassword,
      builder: (_, _) => const ResetPasswordPage(),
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
  ],
);
