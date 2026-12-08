import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('the FAQ and hospital contacts open from the profile', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openTab(tester, 'Profile');

    await tester.tap(find.byTooltip('Help and contact'));
    await tester.pumpAndSettle();

    expect(find.text('Emergency'), findsOneWidget);
    expect(find.text('123'), findsOneWidget);
    expect(find.text('How do I cancel an appointment?'), findsOneWidget);
  });

  testWidgets('tapping a question shows its answer', (tester) async {
    final store = seededMockStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openTab(tester, 'Profile');
    await tester.tap(find.byTooltip('Help and contact'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('When are lab results ready?'));
    await tester.pumpAndSettle();

    expect(
      find.textContaining('Your doctor reviews every result first'),
      findsOneWidget,
    );
  });
}
