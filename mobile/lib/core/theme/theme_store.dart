import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:material_ui/material_ui.dart';

/// Remembers the theme the patient picked so it survives a restart.
class ThemeStore {
  const new([this._storage = const FlutterSecureStorage()]);

  static const _key = 'theme_mode';

  final FlutterSecureStorage _storage;

  Future<ThemeMode?> read() async {
    return switch (await _storage.read(key: _key)) {
      'light' => ThemeMode.light,
      'dark' => ThemeMode.dark,
      _ => null,
    };
  }

  Future<void> save(ThemeMode mode) => _storage.write(
    key: _key,
    value: mode == ThemeMode.dark ? 'dark' : 'light',
  );
}
