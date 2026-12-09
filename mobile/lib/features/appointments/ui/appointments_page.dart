import 'package:hms_mobile/core/ui/load_state_list_view.dart';
import 'package:material_ui/material_ui.dart';

class AppointmentsPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Appointments')),
      body: const EmptyListMessage(
        icon: Icons.calendar_month_outlined,
        title: 'Appointments are coming soon',
        message: 'Your booked visits will appear here.',
      ),
    );
  }
}
