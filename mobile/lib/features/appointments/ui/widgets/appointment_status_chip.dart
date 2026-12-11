import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:material_ui/material_ui.dart';

/// The visit's state, using the words the patient sees in the design.
class AppointmentStatusChip extends StatelessWidget {
  const new({required this.status, super.key});

  final AppointmentStatus status;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final (background, foreground) = switch (status) {
      AppointmentStatus.pending => (
        colorScheme.tertiary,
        colorScheme.onTertiary,
      ),
      AppointmentStatus.confirmed => (
        colorScheme.secondary,
        colorScheme.onSecondary,
      ),
      AppointmentStatus.checkedIn => (
        colorScheme.primaryContainer,
        colorScheme.onPrimaryContainer,
      ),
      AppointmentStatus.inProgress => (
        colorScheme.primary,
        colorScheme.onPrimary,
      ),
      AppointmentStatus.completed => (
        colorScheme.surfaceContainerHighest,
        colorScheme.onSurfaceVariant,
      ),
      AppointmentStatus.cancelled => (
        colorScheme.errorContainer,
        colorScheme.onErrorContainer,
      ),
      AppointmentStatus.noShow => (colorScheme.error, colorScheme.onError),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(switch (status) {
        AppointmentStatus.pending => 'Pending',
        AppointmentStatus.confirmed => 'Confirmed',
        AppointmentStatus.checkedIn => 'Checked in',
        AppointmentStatus.inProgress => 'In progress',
        AppointmentStatus.completed => 'Completed',
        AppointmentStatus.cancelled => 'Cancelled',
        AppointmentStatus.noShow => 'No-show',
      }, style: TextTheme.of(context).bodySmall?.copyWith(color: foreground)),
    );
  }
}
