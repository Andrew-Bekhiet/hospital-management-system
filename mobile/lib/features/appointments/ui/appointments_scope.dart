import 'dart:async';

import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/appointments/state/appointments_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the appointments screen's state and starts its first fetch.
class AppointmentsScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<AppointmentsRepository>();
    return ChangeNotifierProvider(
      create: (_) {
        final notifier = AppointmentsNotifier(repository);
        unawaited(notifier.load());
        return notifier;
      },
      child: child,
    );
  }
}
