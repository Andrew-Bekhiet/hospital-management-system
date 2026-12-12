import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/ui/widgets/department_icon.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  for (final (name, icon) in [
    ('Cardiology', Icons.favorite),
    ('Dermatology', Icons.face_retouching_natural),
    ('Pediatrics', Icons.child_care),
    ('Neurology', Icons.psychology),
    ('Internal Medicine', Icons.monitor_heart_outlined),
    ('Orthopedics', Icons.accessibility_new),
    ('Ophthalmology', Icons.visibility_outlined),
    ('ENT', Icons.hearing),
    ('Dentistry', Icons.sentiment_satisfied_alt),
    ('Radiology', Icons.local_hospital_outlined),
  ]) {
    test('$name shows its own icon', () {
      expect(departmentIcon(departmentNamed(name)), icon);
    });
  }
}

Department departmentNamed(String name) =>
    Department(id: 1, code: 'X', name: name, isActive: true);
