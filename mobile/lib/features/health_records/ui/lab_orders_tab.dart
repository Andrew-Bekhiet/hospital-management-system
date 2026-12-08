import 'package:hms_mobile/core/ui/loaded_list_view.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_order.dart';
import 'package:hms_mobile/features/health_records/ui/document_tile.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class LabOrdersTab extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return LoadedListView<LabOrder>(
      empty: const EmptyListMessage(
        icon: Icons.biotech_outlined,
        title: 'No lab tests yet',
        message: 'Tests your doctor requests, and their results, appear here.',
      ),
      itemBuilder: (context, order) {
        final result = order.result;
        if (result == null) return _PendingLabOrderCard(order: order);
        final releasedOn = MaterialLocalizations.of(
          context,
        ).formatShortDate(result.releasedOn);
        return DocumentTile(
          icon: Icons.biotech_outlined,
          title: order.testName,
          subtitle: 'Result released $releasedOn',
          fileName: 'lab-result-${order.id}.pdf',
          download: () =>
              context.read<HealthRecordsRepository>().downloadLabResult(
                order.id,
              ),
        );
      },
    );
  }
}

class _PendingLabOrderCard extends StatelessWidget {
  const new({required this.order});

  final LabOrder order;

  @override
  Widget build(BuildContext context) {
    final orderedOn = MaterialLocalizations.of(
      context,
    ).formatShortDate(order.orderedOn);
    return Card.outlined(
      margin: EdgeInsets.zero,
      child: ListTile(
        leading: const Icon(Icons.hourglass_top_outlined),
        title: Text(order.testName),
        subtitle: Text('Requested $orderedOn by ${order.doctor.name}'),
        trailing: Chip(label: Text(_progressOf(order.status))),
      ),
    );
  }

  static String _progressOf(LabOrderStatus status) => switch (status) {
    LabOrderStatus.pending => 'Requested',
    LabOrderStatus.inProgress => 'In the lab',
    LabOrderStatus.readyForReview => 'Doctor reviewing',
    LabOrderStatus.released => 'Released',
  };
}
