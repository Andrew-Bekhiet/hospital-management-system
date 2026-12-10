import 'package:hms_mobile/core/ui/initials.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';
import 'package:material_ui/material_ui.dart';

/// The doctor's portrait stand-in: a soft gradient circle with their
/// initials, since the API carries no photo.
class DoctorAvatar extends StatelessWidget {
  const new({required this.doctor, this.radius = 28, super.key});

  final Doctor doctor;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final isFemale = doctor.gender == 'female';
    final fill = isFemale ? colorScheme.tertiary : colorScheme.secondary;
    final onFill = isFemale ? colorScheme.onTertiary : colorScheme.onSecondary;
    return Container(
      width: radius * 2,
      height: radius * 2,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [fill, Color.lerp(fill, colorScheme.primary, 0.45)!],
        ),
        border: Border.all(
          color: colorScheme.surface,
          width: radius >= 40 ? 4 : 2,
        ),
        boxShadow: [
          BoxShadow(
            color: colorScheme.primary.withValues(alpha: 0.25),
            blurRadius: radius * 0.6,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Text(
        initialsOf(doctor.name),
        style: textTheme.titleMedium?.copyWith(
          color: onFill,
          fontWeight: FontWeight.w700,
          fontSize: radius * 0.6,
        ),
      ),
    );
  }
}
