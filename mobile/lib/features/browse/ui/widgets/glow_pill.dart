import 'package:material_ui/material_ui.dart';

/// A capsule with a coloured, softly glowing edge, like a selected chip in a
/// media app. Used for a doctor's areas of concern and availability.
class GlowPill extends StatelessWidget {
  const new({
    required this.label,
    required this.icon,
    required this.color,
    required this.onColor,
    this.isSelected = true,
    super.key,
  });

  final String label;
  final IconData icon;
  final Color color;
  final Color onColor;
  final bool isSelected;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
      decoration: BoxDecoration(
        color: color.withValues(alpha: isSelected ? 0.3 : 0.1),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(
          color: color.withValues(alpha: isSelected ? 0.9 : 0.3),
        ),
        boxShadow: isSelected
            ? [
                BoxShadow(
                  color: color.withValues(alpha: 0.45),
                  blurRadius: 16,
                  spreadRadius: 1,
                ),
              ]
            : const [],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 16, color: onColor),
          const SizedBox(width: 6),
          Text(
            label,
            style: TextTheme.of(context).labelLarge?.copyWith(color: onColor),
          ),
        ],
      ),
    );
  }
}
