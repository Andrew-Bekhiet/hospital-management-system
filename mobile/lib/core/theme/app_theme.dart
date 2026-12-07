import 'package:material_ui/material_ui.dart';

// Palette agreed for the project: https://colorhunt.co/palette/3674b5578fcaa1e3f9d1f8ef
// The full theme (type scale, components) lands in its own issue.
abstract final class AppTheme {
  static final light = ThemeData(
    useMaterial3: true,
    inputDecorationTheme: const InputDecorationThemeData(
      border: OutlineInputBorder(),
    ),
    colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF3674B5))
        .copyWith(
          primary: const Color(0xFF3674B5),
          secondary: const Color(0xFF578FCA),
          primaryContainer: const Color(0xFFA1E3F9),
          secondaryContainer: const Color(0xFFD1F8EF),
        ),
  );
}
