import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:material_ui/material_ui.dart';

/// Matched against the start of each word of a department's name, so "ent"
/// finds ENT but not Dentistry.
const _iconsByWordStart = <(String, IconData)>[
  ('cardio', Icons.favorite),
  ('derma', Icons.face_retouching_natural),
  ('pediat', Icons.child_care),
  ('neuro', Icons.psychology),
  ('internal', Icons.monitor_heart_outlined),
  ('ortho', Icons.accessibility_new),
  ('ophthal', Icons.visibility_outlined),
  ('ent', Icons.hearing),
  ('pulmo', Icons.air),
  ('dent', Icons.sentiment_satisfied_alt),
  ('laborator', Icons.science_outlined),
  ('admin', Icons.admin_panel_settings_outlined),
];

/// The line icon a department shows, keyed by its name.
IconData departmentIcon(Department department) {
  final words = department.name.toLowerCase().split(RegExp('[^a-z]+'));
  for (final (wordStart, icon) in _iconsByWordStart) {
    if (words.any((word) => word.startsWith(wordStart))) return icon;
  }
  return Icons.local_hospital_outlined;
}
