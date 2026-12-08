import 'package:hms_mobile/core/ui/load_state_list_view.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/ui/document_tile.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class EncountersTab extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return LoadStateListView<Encounter>(
      empty: const EmptyListMessage(
        icon: Icons.event_note_outlined,
        title: 'No visits yet',
        message: 'After each visit, its record appears here.',
      ),
      itemBuilder: (context, encounter) => DocumentTile(
        icon: Icons.description_outlined,
        title: encounter.doctor.name,
        subtitle: MaterialLocalizations.of(context)
            .formatShortDate(encounter.visitDate),
        fileName: 'visit-record-${encounter.id}.pdf',
        download: () => context
            .read<HealthRecordsRepository>()
            .downloadEncounterRecord(encounter.id),
      ),
    );
  }
}
