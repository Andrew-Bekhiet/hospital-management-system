import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/state/document_download.dart';
import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the medical summary the three tabs show, fetched once, and the
/// document download shared by visits and lab results.
class HealthRecordsScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final repository = context.read<HealthRecordsRepository>();
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => startLoading(repository.fetchMedicalSummary),
        ),
        ChangeNotifierProvider(
          create: (context) => DocumentDownload(context.read<DocumentOpener>()),
        ),
      ],
      child: child,
    );
  }
}
