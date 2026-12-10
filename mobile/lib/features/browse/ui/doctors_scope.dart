import 'dart:async';

import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/state/doctors_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides one doctors list and starts its first fetch. [departmentId]
/// narrows it to one department; null lists every doctor.
class DoctorsScope extends StatelessWidget {
  const new({required this.child, this.departmentId, super.key});

  final int? departmentId;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<BrowseRepository>();
    return ChangeNotifierProvider(
      create: (_) {
        final notifier = DoctorsNotifier(
          repository,
          departmentId: departmentId,
        );
        unawaited(notifier.load());
        return notifier;
      },
      child: child,
    );
  }
}
