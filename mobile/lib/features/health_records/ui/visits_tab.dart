import 'package:hms_mobile/core/ui/loaded_list_view.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/ui/document_tile.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class VisitsTab extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return LoadedListView<Encounter>(
      empty: const EmptyListMessage(
        icon: Icons.event_note_outlined,
        title: 'No visits yet',
        message: 'After each visit, its record appears here.',
      ),
      itemBuilder: (context, visit) => DocumentTile(
        icon: Icons.description_outlined,
        title: visit.doctor.name,
        subtitle: MaterialLocalizations.of(context)
            .formatShortDate(visit.visitDate),
        fileName: 'visit-record-${visit.id}.pdf',
        download: () => context
            .read<HealthRecordsRepository>()
            .downloadEncounterRecord(visit.id),
      ),
    );
  }
}
