import 'package:hms_mobile/core/theme/theme_store.dart';
import 'package:material_ui/material_ui.dart';

/// Holds the app's theme choice and writes it down when the patient changes it.
class ThemeController extends ChangeNotifier {
  new(this._store, [this._mode = ThemeMode.system]);

  final ThemeStore _store;
  ThemeMode _mode;

  ThemeMode get mode => _mode;

  Future<void> restore() async {
    _mode = await _store.read() ?? ThemeMode.system;
    notifyListeners();
  }

  Future<void> setDark(bool dark) async {
    final mode = dark ? ThemeMode.dark : ThemeMode.light;
    if (_mode == mode) return;
    _mode = mode;
    notifyListeners();
    await _store.save(mode);
  }
}
