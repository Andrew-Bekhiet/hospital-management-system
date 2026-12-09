import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('each prescription shows its medications and instructions', (
    tester,
  ) async {
    final store = MockStore()
      ..addAccount(
        email: seededPatientEmail,
        password: seededPatientPassword,
        profile: {'name': 'Salma Fathy', 'phone': '+20 111 222 3301'},
        rows: {
          'prescriptions': [
            {
              'id': 4,
              'prescribed_on': '2026-11-20',
              'doctor': {'id': 7, 'name': 'Dr. Hana Mostafa'},
              'items': [
                {
                  'medication': 'Amoxicillin',
                  'dosage': '500 mg',
                  'instructions': 'One capsule every 8 hours for 7 days',
                },
                {
                  'medication': 'Paracetamol',
                  'dosage': '1 g',
                  'instructions': 'When needed for fever, at most 4 a day',
                },
              ],
            },
          ],
        },
      );
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );

    await openFromMore(tester, 'Health records');

    await tester.tap(find.text('Prescriptions'));
    await tester.pumpAndSettle();

    expect(find.text('Dr. Hana Mostafa'), findsOneWidget);
    expect(find.text('Nov 20, 2026'), findsOneWidget);
    expect(find.text('Amoxicillin 500 mg'), findsOneWidget);
    expect(find.text('One capsule every 8 hours for 7 days'), findsOneWidget);
    expect(find.text('Paracetamol 1 g'), findsOneWidget);
    expect(find.text('When needed for fever, at most 4 a day'), findsOneWidget);
  });

  testWidgets('a patient with no prescriptions is told so', (tester) async {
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

    await openFromMore(tester, 'Health records');

    await tester.tap(find.text('Prescriptions'));
    await tester.pumpAndSettle();

    expect(find.text('No prescriptions yet'), findsOneWidget);
  });
}
