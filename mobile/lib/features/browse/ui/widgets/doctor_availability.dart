import 'package:hms_mobile/features/browse/data/models/doctor.dart';
import 'package:hms_mobile/features/browse/ui/widgets/glow_pill.dart';
import 'package:material_ui/material_ui.dart';

enum DoctorAvailability { today, tomorrow, later, none }

/// The next day this doctor works, starting today.
({DoctorAvailability kind, DateTime? date}) availabilityOf(Doctor doctor) {
  final today = DateUtils.dateOnly(DateTime.now());
  for (var offset = 0; offset < 7; offset++) {
    final date = today.add(Duration(days: offset));
    if (!doctor.workingDays.contains(date.weekday)) continue;
    return (
      kind: switch (offset) {
        0 => DoctorAvailability.today,
        1 => DoctorAvailability.tomorrow,
        _ => DoctorAvailability.later,
      },
      date: date,
    );
  }
  return (kind: DoctorAvailability.none, date: null);
}

String availabilityLabel(BuildContext context, Doctor doctor) {
  final availability = availabilityOf(doctor);
  final localizations = MaterialLocalizations.of(context);
  return switch (availability.kind) {
    DoctorAvailability.today => 'Available Today',
    DoctorAvailability.tomorrow => 'Available Tomorrow',
    DoctorAvailability.later =>
      'Available ${localizations.formatMediumDate(availability.date!)}',
    DoctorAvailability.none => 'No availability',
  };
}

/// The "Available Today/Tomorrow" chip. On the doctor page it glows; in the
/// list it is a quieter mint pill.
class DoctorAvailabilityChip extends StatelessWidget {
  const new({required this.doctor, this.isGlowing = false, super.key});

  final Doctor doctor;
  final bool isGlowing;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final label = availabilityLabel(context, doctor);
    final isAvailable = availabilityOf(doctor).kind != DoctorAvailability.none;
    if (isGlowing) {
      return GlowPill(
        label: label,
        icon: isAvailable ? Icons.event_available : Icons.event_busy,
        color: colorScheme.secondary,
        onColor: colorScheme.onSecondary,
        isSelected: isAvailable,
      );
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: isAvailable
            ? colorScheme.tertiary
            : colorScheme.surfaceContainerHighest,
        borderRadius: BorderRadius.circular(999),
      ),
      child: Text(
        label,
        style: TextTheme.of(context).bodySmall?.copyWith(
          color: isAvailable
              ? colorScheme.onTertiary
              : colorScheme.onSurfaceVariant,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}
