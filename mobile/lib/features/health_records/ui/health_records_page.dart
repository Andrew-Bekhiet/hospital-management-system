import 'package:hms_mobile/features/health_records/ui/encounters_tab.dart';
import 'package:hms_mobile/features/health_records/ui/lab_orders_tab.dart';
import 'package:hms_mobile/features/health_records/ui/prescriptions_tab.dart';
import 'package:material_ui/material_ui.dart';

class HealthRecordsPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 3,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Health records'),
          bottom: const TabBar(
            tabs: [
              Tab(text: 'Visits'),
              Tab(text: 'Prescriptions'),
              Tab(text: 'Lab tests'),
            ],
          ),
        ),
        body: const TabBarView(
          children: [EncountersTab(), PrescriptionsTab(), LabOrdersTab()],
        ),
      ),
    );
  }
}
