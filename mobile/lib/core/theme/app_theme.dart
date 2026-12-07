import 'package:material_ui/material_ui.dart';

// Palette agreed for the project: https://colorhunt.co/palette/3674b5578fcaa1e3f9d1f8ef
// The full theme (type scale, components) lands in its own issue.
class AppTheme {
  static const Color primaryBlue = Color(0xFF578FCA);
  static const Color secondaryCyan = Color(0xFFA1E3F9);
  static const Color mintGreen = Color(0xFFD1F8EF);

  static const Color headingText = Color(0xFF17324D);
  static const Color bodyText = Color(0xFF263B50);
  static const Color secondaryText = Color(0xFF647789);
  static const Color buttonText = Color(0xFF102A43);
  static const Color pageBackground = Color(0xFFF7FAFC);

  static final ThemeData lightMode = ThemeData(
    brightness: Brightness.light,
    useMaterial3: true,
    inputDecorationTheme: const InputDecorationThemeData(
      border: OutlineInputBorder(),
    ),
    scaffoldBackgroundColor: pageBackground,
    colorScheme: const ColorScheme.light(
      primary: primaryBlue,
      onPrimary: buttonText,
      secondary: secondaryCyan,
      onSecondary: headingText,
      tertiary: mintGreen,
      onTertiary: headingText,
      onSurface: headingText,
      onSurfaceVariant: secondaryText,
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: pageBackground,
      foregroundColor: headingText,
      elevation: 0,
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: primaryBlue,
        foregroundColor: buttonText,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: primaryBlue),
    ),
    textTheme: const TextTheme(
      titleLarge: TextStyle(color: headingText, fontWeight: FontWeight.bold),
      titleMedium: TextStyle(color: headingText, fontWeight: FontWeight.bold),
      bodyMedium: TextStyle(color: bodyText),
      bodySmall: TextStyle(color: secondaryText),
    ),
  );

  static final ThemeData darkMode = ThemeData(
    brightness: Brightness.dark,
    useMaterial3: true,
    inputDecorationTheme: const InputDecorationThemeData(
      border: OutlineInputBorder(),
    ),
    scaffoldBackgroundColor: const Color(0xFF0D151C),
    colorScheme: const ColorScheme.dark(
      primary: Color(0xFF7CCDF0),
      onPrimary: buttonText,
      secondary: secondaryCyan,
      onSecondary: buttonText,
      tertiary: Color(0xFF8ADFD0),
      onTertiary: Color(0xFF0B2924),
      surface: Color(0xFF13202B),
      onSurface: Color(0xFFF1F5F9),
      onSurfaceVariant: Color(0xFF94A3B8),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Color(0xFF0D151C),
      foregroundColor: Color(0xFFF1F5F9),
      elevation: 0,
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: const Color(0xFF7CCDF0),
        foregroundColor: buttonText,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(foregroundColor: const Color(0xFF7CCDF0)),
    ),
    textTheme: const TextTheme(
      titleLarge: TextStyle(
        color: Color(0xFFF1F5F9),
        fontWeight: FontWeight.bold,
      ),
      titleMedium: TextStyle(
        color: Color(0xFFF1F5F9),
        fontWeight: FontWeight.bold,
      ),
      bodyMedium: TextStyle(color: Color(0xFFE2E8F0)),
      bodySmall: TextStyle(color: Color(0xFF94A3B8)),
    ),
  );
}
