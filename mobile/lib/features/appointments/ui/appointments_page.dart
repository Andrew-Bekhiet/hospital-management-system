import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/ui/active_tab.dart';
import 'package:hms_mobile/core/ui/load_failed_message.dart';
import 'package:hms_mobile/features/appointments/data/appointments_overview.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/state/appointments_notifier.dart';
import 'package:hms_mobile/features/appointments/ui/widgets/appointment_card.dart';
import 'package:hms_mobile/features/appointments/ui/widgets/queue_card.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// The patient's upcoming visits and today's queue place. The backend decides
/// which visits can still be cancelled or moved, and a visit shows a queue
/// number only once reception has checked the patient in.
class AppointmentsPage extends StatefulWidget {
  const new({super.key});

  @override
  State<AppointmentsPage> createState() => _AppointmentsPageState();
}

class _AppointmentsPageState extends State<AppointmentsPage>
    with RefreshOnTabActivation {
  @override
  int get tabIndex => AppRoutes.appointmentsTab;

  @override
  void onTabActivated() => unawaited(_reloadQuietly());

  /// Reloads without interrupting the patient. A failure keeps what is on
  /// screen; pull to refresh tells them why.
  Future<void> _reloadQuietly() async {
    try {
      await context.read<AppointmentsNotifier>().refresh();
    } on ApiException {
      // The screen still shows the last good list.
    }
  }

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<AppointmentsNotifier>();
    return Scaffold(
      appBar: AppBar(title: const Text('My Appointments')),
      body: switch (notifier.state) {
        Loading() => const Center(child: CircularProgressIndicator()),
        LoadFailed(:final message) => LoadFailedMessage(
          message: message,
          onRetry: notifier.load,
        ),
        Loaded(:final data) => _AppointmentsContent(overview: data),
      },
    );
  }
}

class _AppointmentsContent extends StatelessWidget {
  const new({required this.overview});

  final AppointmentsOverview overview;

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<AppointmentsNotifier>();
    final textTheme = TextTheme.of(context);
    final queueTicket = overview.queueTicket;
    return RefreshIndicator(
      onRefresh: () => _refresh(context, notifier),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          if (queueTicket != null) ...[
            QueueCard(ticket: queueTicket),
            const SizedBox(height: 20),
          ],
          Text('Upcoming', style: textTheme.titleLarge),
          const SizedBox(height: 12),
          if (overview.upcoming.isEmpty)
            const _NoUpcomingAppointments()
          else
            for (final (index, appointment) in overview.upcoming.indexed) ...[
              if (index > 0) const SizedBox(height: 12),
              _AppointmentListItem(appointment: appointment),
            ],
        ],
      ),
    );
  }
}

class _AppointmentListItem extends StatelessWidget {
  const new({required this.appointment});

  final Appointment appointment;

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<AppointmentsNotifier>();
    return AppointmentCard(
      appointment: appointment,
      isCancelling: notifier.cancellingId == appointment.id,
      onReschedule: () => _reschedule(context),
      onCancel: () => _cancel(context),
    );
  }

  Future<void> _cancel(BuildContext context) async {
    final notifier = context.read<AppointmentsNotifier>();
    final messenger = ScaffoldMessenger.of(context);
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
    if (confirmed != true) return;
    try {
      await notifier.cancel(appointment.id);
      messenger.showSnackBar(
        const SnackBar(content: Text('Appointment cancelled.')),
      );
    } on ApiException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  Future<void> _reschedule(BuildContext context) async {
    final router = GoRouter.of(context);
    final notifier = context.read<AppointmentsNotifier>();
    final messenger = ScaffoldMessenger.of(context);
    final moved = await router.push<bool>(
      AppRoutes.rescheduleRoute(appointment.id),
      extra: appointment,
    );
    if (moved != true) return;
    try {
      await notifier.refresh();
    } on ApiException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    }
  }
}

class _NoUpcomingAppointments extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 48),
      child: Column(
        children: [
          Icon(
            Icons.event_busy_outlined,
            size: 48,
            color: colorScheme.onSurfaceVariant,
          ),
          const SizedBox(height: 12),
          Text('No upcoming appointments', style: textTheme.titleMedium),
          const SizedBox(height: 4),
          Text(
            'Find a doctor and book a visit to see it here.',
            textAlign: TextAlign.center,
            style: textTheme.bodyMedium?.copyWith(
              color: colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () => context.go(AppRoutes.browse),
            child: const Text('Find a doctor'),
          ),
        ],
      ),
    );
  }
}

Future<void> _refresh(
  BuildContext context,
  AppointmentsNotifier notifier,
) async {
  final messenger = ScaffoldMessenger.of(context);
  try {
    await notifier.refresh();
  } on ApiException catch (error) {
    messenger.showSnackBar(SnackBar(content: Text(error.message)));
  }
}
