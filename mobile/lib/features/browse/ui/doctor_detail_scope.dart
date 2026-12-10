import 'dart:async';

import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/state/doctor_detail_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides one doctor's detail and starts its first fetch.
class DoctorDetailScope extends StatelessWidget {
  const new({required this.doctorId, required this.child, super.key});

  final int doctorId;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<BrowseRepository>();
    return ChangeNotifierProvider(
      create: (_) {
        final notifier = DoctorDetailNotifier(repository, doctorId);
        unawaited(notifier.load());
        return notifier;
      },
      child: child,
    );
  }
}
