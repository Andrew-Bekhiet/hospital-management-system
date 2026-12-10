import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/appointments/ui/appointments_page.dart';
import 'package:hms_mobile/features/search/ui/search_page.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  for (final (page, title) in const [
    (SearchPage(), 'Search is coming soon'),
    (AppointmentsPage(), 'Appointments are coming soon'),
  ]) {
    testWidgets('"$title" is centered across the screen', (tester) async {
      await tester.pumpWidget(MaterialApp(home: page));

      expect(
        tester.getCenter(find.text(title)).dx,
        tester.getCenter(find.byType(Scaffold)).dx,
      );
    });
  }
}
