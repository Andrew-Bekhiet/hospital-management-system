import 'package:hms_mobile/features/browse/data/models/doctor.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_avatar.dart';
import 'package:material_ui/material_ui.dart';

/// The expanded app bar of the doctor page: a soft portrait area with the
/// white name bar along its bottom edge. As the page scrolls, only the name
/// survives in the collapsed app bar.
class DoctorPortraitHeader extends StatelessWidget {
  const new({required this.doctor, super.key});

  final Doctor doctor;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Stack(
      fit: StackFit.expand,
      children: [
        DecoratedBox(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: [
                colorScheme.secondary.withValues(alpha: 0.65),
                colorScheme.tertiary.withValues(alpha: 0.55),
              ],
            ),
          ),
        ),
        Positioned(
          top: 64,
          left: 0,
          right: 0,
          child: Center(child: DoctorAvatar(doctor: doctor, radius: 58)),
        ),
        Positioned(
          left: 0,
          right: 0,
          bottom: 0,
          child: Container(
            padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
            decoration: BoxDecoration(
              color: colorScheme.surface,
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(28),
              ),
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(doctor.name, style: textTheme.titleLarge),
                const SizedBox(height: 4),
                Text(
                  doctor.specialty,
                  style: textTheme.bodyMedium?.copyWith(
                    color: colorScheme.primary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
