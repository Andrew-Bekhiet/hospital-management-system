---
name: add-flutter-feature
description: Add a screen or feature to the Flutter app in mobile/. Use when building any new Flutter screen, model or API call.
---

# Add a Flutter feature

Read `documentation/standards/flutter.md` first; this skill is the order of work.

1. **Model.** In `lib/features/<feature>/data/`, freezed models whose fields are the API contract's keys in camelCase, a retrofit interface for the endpoints built on the shared `Dio`, and a repository the state layer calls. Then `dart run build_runner build`. Until the endpoint exists, add fake routes with fictional data, shaped as the API contract says, in `test/support/fake_backend/`.
2. **State.** In `state/`, a `ChangeNotifier` that owns loading / data / error and calls the repository. Register it with a `ChangeNotifierProvider` where the feature's route is built.
3. **UI.** In `ui/`, one widget class per screen, plus classes for parts reused or over ~100 lines. Theme colors and `TextTheme` only. Show loading, empty and error states, with the API's error message.
4. **Test.** A widget test that pumps the app with `pumpHmsApp` from `test/support/test_app.dart` against the mock backend and checks the main behaviour (the list shows, the button books, the error appears).
5. **Check.** From `mobile/`: `dart run build_runner build`, `dart format .`, `dart analyze --fatal-infos`, `flutter test`, then run the app and walk the screen.
