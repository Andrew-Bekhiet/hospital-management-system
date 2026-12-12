import 'package:hms_mobile/core/ui/load_state_list_view.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/data/models/medical_summary.dart';
import 'package:hms_mobile/features/health_records/ui/document_tile.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class EncountersTab extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return LoadStateListView<MedicalSummary, Encounter>(
      itemsOf: (summary) => summary.encounters,
      empty: const EmptyListMessage(
        icon: Icons.event_note_outlined,
        title: 'No visits yet',
        message: 'After each visit, its record appears here.',
      ),
      itemBuilder: (context, encounter) {
        final visitDate = MaterialLocalizations.of(context)
            .formatShortDate(encounter.visitDate);
        if (encounter.recordFileName == null) {
          return Card.outlined(
            margin: EdgeInsets.zero,
            child: ListTile(
              leading: const Icon(Icons.description_outlined),
              title: Text(encounter.doctor.name),
              subtitle: Text(visitDate),
              trailing: Text(
                'No record file yet',
                style: TextTheme.of(context).bodySmall,
              ),
            ),
          );
        }
        return DocumentTile(
          icon: Icons.description_outlined,
          title: encounter.doctor.name,
          subtitle: visitDate,
          fileName: 'visit-record-${encounter.id}.pdf',
          download: () => context
              .read<HealthRecordsRepository>()
              .downloadEncounterRecord(encounter.id),
        );
      },
    );
  }
}
