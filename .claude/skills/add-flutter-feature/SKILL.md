---
name: add-flutter-feature
description: Add a screen or feature to the Flutter app in mobile/. Use when building any new Flutter screen, model or API call.
---

# Add a Flutter feature

Read `documentation/standards/flutter.md` first; this skill is the order of work.

1. **Model.** In `lib/features/<feature>/data/`, a `@JsonSerializable()` model whose fields are the API contract's keys in camelCase, then `dart run build_runner build`. A repository class whose methods call the shared client in `lib/core/networking/`. Until the endpoint exists, add a fake repository returning hard-coded fictional data with the same interface.
2. **State.** In `state/`, a `ChangeNotifier` that owns loading / data / error and calls the repository. Register it with a `ChangeNotifierProvider` where the feature's route is built.
3. **UI.** In `ui/`, one widget class per screen, plus classes for parts reused or over ~100 lines. Theme colors and `TextTheme` only. Show loading, empty and error states, with the API's error message.
4. **Test.** A widget test that pumps the screen with the fake repository and checks the main behaviour (the list shows, the button books, the error appears).
5. **Check.** From `mobile/`: `dart run build_runner build`, `dart format .`, `dart analyze --fatal-infos`, `flutter test`, then run the app and walk the screen.
