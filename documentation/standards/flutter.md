# Flutter standard

Extends `clean-code.md`. `very_good_analysis` enforces most of it; `dart analyze --fatal-infos` must be clean.

## Structure

```
lib/
  core/        networking, theme, shared widgets, constants
  features/
    <feature>/ data/ (API calls, models), state/ (ChangeNotifier), ui/ (screens, widgets)
  main.dart
```

## Rules

- Widgets are classes. A method that returns a widget becomes a `StatelessWidget`.
- Colors come from `Theme.of(context).colorScheme`, text styles from `TextTheme.of(context)`. No hard-coded colors or inline `TextStyle`.
- State lives in a `ChangeNotifier` exposed with Provider; screens read it with `context.watch` / `context.read`. Screens hold no HTTP calls.
- All HTTP goes through the shared client in `core/networking`, which attaches the token from secure storage and turns error responses into one exception type.
- Models parse JSON in a `fromJson` factory using the field names from the API contract.
- Fix a lint rather than silence it. An `// ignore:` needs a comment on the line above saying why the rule is wrong there.
