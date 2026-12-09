import 'package:hms_mobile/core/theme/theme_controller.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// A pill that slides between a sun and a moon and switches the app theme.
class DayNightSwitch extends StatelessWidget {
  const new({required this.dark, super.key});

  final bool dark;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return Semantics(
      toggled: dark,
      label: 'Day/night mode',
      child: GestureDetector(
        onTap: () => context.read<ThemeController>().setDark(!dark),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOut,
          width: 68,
          height: 36,
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: dark ? colorScheme.surface : colorScheme.tertiary,
            borderRadius: BorderRadius.circular(18),
          ),
          child: AnimatedAlign(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeOut,
            alignment: dark ? Alignment.centerRight : Alignment.centerLeft,
            child: Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: dark ? colorScheme.secondary : colorScheme.surface,
                shape: BoxShape.circle,
              ),
              child: Icon(
                dark ? Icons.dark_mode : Icons.light_mode,
                size: 16,
                color: dark ? colorScheme.onSecondary : colorScheme.onSurface,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
