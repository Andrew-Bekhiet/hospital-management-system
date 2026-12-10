# Flutter standard

Extends `clean-code.md`. `very_good_analysis` enforces most of it; `dart analyze --fatal-infos` must be clean.

## Structure

```
lib/
  app/         root widget, router, dependency wiring, mocks of unready endpoints
  core/        networking, theme, constants, state/ and ui/ (shared form state and widgets)
  features/
    <feature>/ data/ (API calls, models), state/ (ChangeNotifier), ui/ (screens, widgets)
  main.dart
```

## Rules

- Widgets are classes. A method that returns a widget becomes a `StatelessWidget`.
- Colors come from `Theme.of(context).colorScheme`, text styles from `TextTheme.of(context)`. No hard-coded colors or inline `TextStyle`.
- State lives in a `ChangeNotifier` exposed with Provider; screens read it with `context.watch` / `context.read`. Screens hold no HTTP calls.
- All HTTP goes through the one `Dio` from `createApiDio` in `core/networking`, which attaches the token from secure storage and turns every failure into `ApiException`. Each feature declares its endpoints as a retrofit interface (`data/<feature>_api.dart`) built on that `Dio`, wrapped by a repository the state layer calls.
- API models are freezed classes with a primary constructor, and json_serializable handles JSON: `@freezed @JsonSerializable() class const X({required final String name, ...}) with _$X { factory fromJson(Map<String, Object?> json) => _$XFromJson(json); Map<String, Object?> toJson() => _$XToJson(this); }`, plus `part '<file>.freezed.dart';` and `part '<file>.g.dart';`. Freezed generates `==`, `hashCode`, `toString` and `copyWith`. In this form it does not generate JSON, hence the explicit `@JsonSerializable()` and `toJson`. Never hand-write `json['...']` parsing.
- Until an endpoint exists, its feature adds `MockRoute`s in `data/mock/` and lists them in `app/mock_api.dart`. Every other request goes to the backend at `API_BASE_URL`, so the app needs a running backend to log in. `--dart-define=MOCK_API=false` turns the remaining mocks off. Once the endpoint exists, move its routes to `test/support/fake_backend/`, with the response shapes the backend really sends.
- Dart fields are camelCase; `build.yaml` maps them to the API's snake_case keys. Use `@JsonKey(name: ...)` only when a key breaks that rule.
- The backend sends times in UTC. Call `toLocal()` before showing one.
- After changing a model, run `dart run build_runner build` and commit the `.g.dart` and `.freezed.dart` files with it. CI fails when generated code is stale.
- Fix a lint rather than silence it. An `// ignore:` needs a comment on the line above saying why the rule is wrong there.
