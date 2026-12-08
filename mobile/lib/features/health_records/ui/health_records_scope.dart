import 'dart:async';

import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/state/document_opening.dart';
import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_order.dart';
import 'package:hms_mobile/features/health_records/data/models/prescription.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the health records lists, each fetched the first time its tab
/// is shown, and the document download shared by visits and lab results.
class HealthRecordsScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<HealthRecordsRepository>();
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => _loaded(
            LoadNotifier<List<Encounter>>(repository.fetchEncounters),
          ),
        ),
        ChangeNotifierProvider(
          create: (_) => _loaded(
            LoadNotifier<List<Prescription>>(repository.fetchPrescriptions),
          ),
        ),
        ChangeNotifierProvider(
          create: (_) =>
              _loaded(LoadNotifier<List<LabOrder>>(repository.fetchLabOrders)),
        ),
        ChangeNotifierProvider(
          create: (context) => DocumentOpening(context.read<DocumentOpener>()),
        ),
      ],
      child: child,
    );
  }

  static LoadNotifier<T> _loaded<T>(LoadNotifier<T> notifier) {
    unawaited(notifier.load());
    return notifier;
  }
}
