import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('the notifications list shows booking and result updates', (
    tester,
  ) async {
    final store = MockStore()
      ..addAccount(
        email: seededPatientEmail,
        password: seededPatientPassword,
        profile: {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'},
        rows: {
          'notifications': [
            {
              'id': 11,
              'type': 'lab_result',
              'title': 'Lab result released',
              'body': 'Your Lipid profile result is ready.',
              'created_at': '2026-11-25T10:30:00',
              'is_read': false,
            },
            {
              'id': 10,
              'type': 'booking',
              'title': 'Appointment confirmed',
              'body': 'Your visit with Dr. Hana Mostafa is confirmed.',
              'created_at': '2026-11-18T09:00:00',
              'is_read': true,
            },
          ],
        },
      );
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );

    await openFromMore(tester, 'Notifications');

    expect(find.text('Lab result released'), findsOneWidget);
    expect(find.text('Your Lipid profile result is ready.'), findsOneWidget);
    expect(find.text('Appointment confirmed'), findsOneWidget);
    expect(
      find.text('Your visit with Dr. Hana Mostafa is confirmed.'),
      findsOneWidget,
    );
    expect(find.text('Nov 25, 2026, 10:30 AM'), findsOneWidget);
  });

  testWidgets('a patient with no notifications is told so', (tester) async {
    final store = MockStore()
      ..addAccount(
        email: seededPatientEmail,
        password: seededPatientPassword,
        profile: {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'},
      );
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );

    await openFromMore(tester, 'Notifications');

    expect(find.text('No notifications yet'), findsOneWidget);
  });
}
