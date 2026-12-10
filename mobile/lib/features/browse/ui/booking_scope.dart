import 'dart:async';

import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/state/booking_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the booking screen's state and loads the doctor's next date.
class BookingScope extends StatelessWidget {
  const new({required this.doctorId, required this.child, super.key});

  final int doctorId;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) {
        final notifier = BookingNotifier(
          context.read<AppointmentsRepository>(),
          context.read<BrowseRepository>(),
          doctorId: doctorId,
        );
        unawaited(notifier.start());
        return notifier;
      },
      child: child,
    );
  }
}
