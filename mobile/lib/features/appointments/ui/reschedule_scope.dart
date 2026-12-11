import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/state/reschedule_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the reschedule screen's state and loads the current visit's day.
/// [appointment] is null when the page is opened without one, as a web
/// reload does; the child then sees [_NoAppointment] instead.
class RescheduleScope extends StatelessWidget {
  const new({required this.appointment, required this.child, super.key});

  final Appointment? appointment;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final appointment = this.appointment;
    if (appointment == null) return const _NoAppointment();
    final repository = context.read<AppointmentsRepository>();
    return ChangeNotifierProvider(
      create: (_) {
        final notifier = RescheduleNotifier(
          repository,
          appointment: appointment,
        );
        unawaited(notifier.start());
        return notifier;
      },
      child: child,
    );
  }
}

class _NoAppointment extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Reschedule Appointment')),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Open this from your appointments list to move a visit.',
                textAlign: TextAlign.center,
                style: TextTheme.of(context).bodyLarge,
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: () => context.go(AppRoutes.appointments),
                child: const Text('Back to my appointments'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
