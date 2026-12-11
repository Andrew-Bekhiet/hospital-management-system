import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/ui/load_state_list_view.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('the empty list message is centered across the screen', (
    tester,
  ) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: EmptyListMessage(
            icon: Icons.event_busy_outlined,
            title: 'No upcoming appointments',
            message: 'Your next visit will appear here.',
          ),
        ),
      ),
    );

    expect(
      tester.getCenter(find.text('No upcoming appointments')).dx,
      tester.getCenter(find.byType(Scaffold)).dx,
    );
  });
}
