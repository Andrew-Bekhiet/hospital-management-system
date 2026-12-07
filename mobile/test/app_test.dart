import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/features/auth/ui/login_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_page.dart';

import 'support/test_app.dart';

void main() {
  testWidgets('a signed-out patient starts on the login screen', (
    tester,
  ) async {
    await pumpHmsApp(tester);

    expect(find.byType(LoginPage), findsOneWidget);
  });

  testWidgets('a stored token opens the app on the profile', (tester) async {
    final store = seededMockStore();

    await pumpHmsApp(
      tester,
      store: store,
      storedToken: signedInTokenFor(store),
    );

    expect(find.byType(ProfilePage), findsOneWidget);
  });
}
