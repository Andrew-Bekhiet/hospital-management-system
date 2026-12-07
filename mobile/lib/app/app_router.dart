import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/auth/ui/register_page.dart';
import 'package:hms_mobile/features/auth/ui/reset_password_page.dart';
import 'package:hms_mobile/features/profile/state/profile_controller.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';

GoRouter createAppRouter(Session session) => GoRouter(
  initialLocation: AppRoutes.profile,
  refreshListenable: session,
  redirect: (context, state) {
    final isSignedOutRoute = AppRoutes.signedOut.contains(
      state.matchedLocation,
    );
    if (!session.isSignedIn && !isSignedOutRoute) return AppRoutes.login;
    if (session.isSignedIn && isSignedOutRoute) return AppRoutes.profile;
    return null;
  },
  routes: [
    GoRoute(path: AppRoutes.login, builder: (_, _) => const LoginPage()),
    GoRoute(path: AppRoutes.register, builder: (_, _) => const RegisterPage()),
    GoRoute(
      path: AppRoutes.resetPassword,
      builder: (_, _) => const ResetPasswordPage(),
    ),
    GoRoute(
      path: AppRoutes.profile,
      builder: (_, _) => const ProfilePage(),
      routes: [
        GoRoute(
          path: 'edit',
          redirect: (_, state) =>
              state.extra is ProfileController ? null : AppRoutes.profile,
          builder: (_, state) =>
              EditProfilePage(controller: state.extra! as ProfileController),
        ),
      ],
    ),
  ],
);
