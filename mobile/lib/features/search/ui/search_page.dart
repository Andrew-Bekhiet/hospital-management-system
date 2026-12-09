import 'package:hms_mobile/core/ui/load_state_list_view.dart';
import 'package:material_ui/material_ui.dart';

class SearchPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Search')),
      body: const EmptyListMessage(
        icon: Icons.search,
        title: 'Search is coming soon',
        message: 'Find doctors, visits and records from here.',
      ),
    );
  }
}
