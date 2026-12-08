import 'package:hms_mobile/core/ui/loaded_list_view.dart';
import 'package:hms_mobile/features/health_records/data/models/prescription.dart';
import 'package:material_ui/material_ui.dart';

class PrescriptionsTab extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return LoadedListView<Prescription>(
      empty: const EmptyListMessage(
        icon: Icons.medication_outlined,
        title: 'No prescriptions yet',
        message: 'Medicines your doctor prescribes appear here.',
      ),
      itemBuilder: (_, prescription) =>
          _PrescriptionCard(prescription: prescription),
    );
  }
}

class _PrescriptionCard extends StatelessWidget {
  const new({required this.prescription});

  final Prescription prescription;

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    final colorScheme = Theme.of(context).colorScheme;
    return Card.outlined(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          spacing: 12,
          children: [
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(prescription.doctor.name, style: textTheme.titleMedium),
                Text(
                  MaterialLocalizations.of(
                    context,
                  ).formatShortDate(prescription.prescribedOn),
                  style: textTheme.bodySmall,
                ),
              ],
            ),
            for (final item in prescription.items)
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                spacing: 12,
                children: [
                  Icon(Icons.medication_outlined, color: colorScheme.primary),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${item.medication} ${item.dosage}',
                          style: textTheme.bodyLarge,
                        ),
                        Text(item.instructions, style: textTheme.bodyMedium),
                      ],
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}
