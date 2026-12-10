import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:material_ui/material_ui.dart';

/// The line icon a department shows, keyed by its code and name.
IconData departmentIcon(Department department) {
  final code = department.code.toUpperCase();
  final name = department.name.toLowerCase();
  if (code == 'CARD' || name.contains('cardio')) return Icons.favorite;
  if (code == 'DERM' || name.contains('derm')) {
    return Icons.face_retouching_natural;
  }
  if (name.contains('pediat')) return Icons.child_care;
  if (code == 'NEURO' || name.contains('neurolog')) return Icons.psychology;
  if (name.contains('pulmo')) return Icons.air;
  if (name.contains('dent')) return Icons.sentiment_satisfied_alt;
  if (code == 'LAB' || name.contains('laborator')) {
    return Icons.science_outlined;
  }
  if (code == 'ADMIN' || name.contains('admin')) {
    return Icons.admin_panel_settings_outlined;
  }
  return Icons.local_hospital_outlined;
}
