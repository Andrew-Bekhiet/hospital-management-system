abstract final class AppRoutes {
  static const login = '/login';
  static const register = '/register';
  static const resetPassword = '/reset-password';
  static const profile = '/profile';
  static const editProfile = '/profile/edit';

  static const Set<String> loggedOutRoutes = {login, register, resetPassword};
}
