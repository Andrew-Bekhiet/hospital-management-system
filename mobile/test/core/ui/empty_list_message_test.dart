import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/appointments/ui/appointments_page.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('"Appointments are coming soon" is centered across the screen', (
    tester,
  ) async {
    await tester.pumpWidget(const MaterialApp(home: AppointmentsPage()));

    expect(
      tester.getCenter(find.text('Appointments are coming soon')).dx,
      tester.getCenter(find.byType(Scaffold)).dx,
    );
  });
}
