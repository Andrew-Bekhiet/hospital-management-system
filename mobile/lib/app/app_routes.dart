abstract final class AppRoutes {
  static const login = '/login';
  static const register = '/register';
  static const resetPassword = '/reset-password';
  static const String home = records;
  static const records = '/records';
  static const notifications = '/notifications';
  static const profile = '/profile';
  static const help = '/help';
  static const editProfileSegment = 'edit';
  static const editProfile = '$profile/$editProfileSegment';

  static const Set<String> loggedOutRoutes = {login, register, resetPassword};
}
