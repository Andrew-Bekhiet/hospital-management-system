import 'dart:async';

import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/state/departments_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the department directory and starts its first fetch.
class DepartmentsScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<BrowseRepository>();
    return ChangeNotifierProvider(
      create: (_) {
        final notifier = DepartmentsNotifier(repository);
        unawaited(notifier.load());
        return notifier;
      },
      child: child,
    );
  }
}
