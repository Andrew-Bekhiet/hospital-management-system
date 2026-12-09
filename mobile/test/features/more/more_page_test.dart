import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/theme/theme_store.dart';
import 'package:hms_mobile/features/more/ui/more_page.dart';
import 'package:hms_mobile/features/more/ui/widgets/day_night_switch.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/test_app.dart';

void main() {
  testWidgets('the day/night switch changes the theme and remembers it', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
    );
    await openTab(tester, 'More');

    Brightness brightness() =>
        Theme.of(tester.element(find.byType(MorePage))).brightness;

    expect(brightness(), Brightness.light);
    expect(find.text('Day/night mode'), findsOneWidget);

    await tester.tap(find.byType(DayNightSwitch));
    await tester.pumpAndSettle();

    expect(brightness(), Brightness.dark);
    expect(await const ThemeStore().read(), ThemeMode.dark);

    await tester.tap(find.byType(DayNightSwitch));
    await tester.pumpAndSettle();

    expect(brightness(), Brightness.light);
    expect(await const ThemeStore().read(), ThemeMode.light);
  });

  testWidgets('a saved dark theme is used again after a restart', (
    tester,
  ) async {
    final store = seededMockStore();
    await pumpHmsApp(
      tester,
      store: store,
      storedToken: issueSeededPatientToken(store),
      themeMode: ThemeMode.dark,
    );
    await openTab(tester, 'More');

    expect(
      Theme.of(tester.element(find.byType(MorePage))).brightness,
      Brightness.dark,
    );
  });
}
