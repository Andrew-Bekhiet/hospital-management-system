import 'package:hms_mobile/core/ui/initials.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/ui/widgets/appointment_status_chip.dart';
import 'package:material_ui/material_ui.dart';

/// One upcoming visit: doctor, when, status, and the two actions the backend
/// decides whether to accept.
class AppointmentCard extends StatelessWidget {
  const new({
    required this.appointment,
    required this.onReschedule,
    required this.onCancel,
    this.isCancelling = false,
    super.key,
  });

  final Appointment appointment;
  final VoidCallback onReschedule;
  final VoidCallback onCancel;
  final bool isCancelling;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final localizations = MaterialLocalizations.of(context);
    final startsAt = appointment.startsAt.toLocal();
    final date = localizations.formatMediumDate(startsAt);
    final time = localizations.formatTimeOfDay(
      TimeOfDay.fromDateTime(startsAt),
    );
    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      color: colorScheme.surface,
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 26,
                  backgroundColor: colorScheme.secondary,
                  child: Text(
                    initialsOf(appointment.doctor.name),
                    style: textTheme.titleMedium?.copyWith(
                      color: colorScheme.onSecondary,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        appointment.doctor.name,
                        style: textTheme.titleMedium,
                      ),
                      Text(
                        appointment.doctor.specialty,
                        style: textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
                AppointmentStatusChip(status: appointment.status),
              ],
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Icon(
                  Icons.calendar_today_outlined,
                  size: 18,
                  color: colorScheme.onSurfaceVariant,
                ),
                const SizedBox(width: 4),
                Text(date, style: textTheme.bodyMedium),
                const SizedBox(width: 16),
                Icon(
                  Icons.schedule,
                  size: 18,
                  color: colorScheme.onSurfaceVariant,
                ),
                const SizedBox(width: 4),
                Text(time, style: textTheme.bodyMedium),
              ],
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: isCancelling ? null : onReschedule,
                    child: const Text('Reschedule'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      foregroundColor: colorScheme.error,
                      side: BorderSide(color: colorScheme.error),
                    ),
                    onPressed: isCancelling ? null : onCancel,
                    child: isCancelling
                        ? SizedBox.square(
                            dimension: 20,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: colorScheme.error,
                            ),
                          )
                        : const Text('Cancel'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
