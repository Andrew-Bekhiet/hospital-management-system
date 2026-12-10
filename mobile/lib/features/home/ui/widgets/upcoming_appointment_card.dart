import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/home/data/home_summary.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class UpcomingAppointmentCard extends StatelessWidget {
  const new({required this.appointment, super.key});

  final Appointment? appointment;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final appointment = this.appointment;
    return Card(
      elevation: 3,
      margin: EdgeInsets.zero,
      color: colorScheme.surface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Icon(
                  Icons.event_available_outlined,
                  color: colorScheme.primary,
                ),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Upcoming Appointment',
                    style: textTheme.titleMedium,
                  ),
                ),
                TextButton(
                  onPressed: () => context.go(AppRoutes.appointments),
                  child: const Text('View All'),
                ),
              ],
            ),
            const SizedBox(height: 8),
            if (appointment == null)
              const _NoUpcomingAppointment()
            else
              _AppointmentDetails(appointment: appointment),
          ],
        ),
      ),
    );
  }
}

class _AppointmentDetails extends StatelessWidget {
  const new({required this.appointment});

  final Appointment appointment;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final localizations = MaterialLocalizations.of(context);
    final startsAt = appointment.startsAt.toLocal();
    final date = localizations.formatShortDate(startsAt);
    final time = localizations.formatTimeOfDay(
      TimeOfDay.fromDateTime(startsAt),
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            CircleAvatar(
              radius: 28,
              backgroundColor: colorScheme.secondary,
              child: Text(
                _initials(appointment.doctor.name),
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
                  Text(appointment.doctor.name, style: textTheme.titleMedium),
                  Text(
                    appointment.doctor.specialty,
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
            ),
            _AppointmentStatusChip(status: appointment.status),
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
            Icon(Icons.schedule, size: 18, color: colorScheme.onSurfaceVariant),
            const SizedBox(width: 4),
            Text(time, style: textTheme.bodyMedium),
          ],
        ),
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            style: FilledButton.styleFrom(
              backgroundColor: colorScheme.onSurface,
              foregroundColor: colorScheme.surface,
            ),
            onPressed: () => _confirmCancel(context),
            icon: const Icon(Icons.close),
            label: const Text('Cancel'),
          ),
        ),
      ],
    );
  }

  Future<void> _confirmCancel(BuildContext context) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Cancel this appointment?'),
        content: const Text('The slot will be released for another patient.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Keep it'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Cancel appointment'),
          ),
        ],
      ),
    );
    if (confirmed != true || !context.mounted) return;
    final repository = context.read<AppointmentsRepository>();
    final notifier = context.read<LoadNotifier<HomeSummary>>();
    final messenger = ScaffoldMessenger.of(context);
    try {
      await repository.cancelAppointment(appointment.id);
      await notifier.load();
      messenger.showSnackBar(
        const SnackBar(content: Text('Appointment cancelled.')),
      );
    } on ApiException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  String _initials(String name) => name
      .split(RegExp(r'\s+'))
      .where((word) => word.isNotEmpty && !word.endsWith('.'))
      .take(2)
      .map((word) => word[0].toUpperCase())
      .join();
}

class _AppointmentStatusChip extends StatelessWidget {
  const new({required this.status});

  final AppointmentStatus status;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: colorScheme.secondary,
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
      }, style: textTheme.bodySmall?.copyWith(color: colorScheme.onSecondary)),
    );
  }
}

class _NoUpcomingAppointment extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          Icon(Icons.event_busy_outlined, color: colorScheme.onSurfaceVariant),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('No upcoming appointments', style: textTheme.titleSmall),
                Text(
                  'Your next visit will appear here.',
                  style: textTheme.bodySmall,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
