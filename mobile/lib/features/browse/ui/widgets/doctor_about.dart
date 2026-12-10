import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

/// The About paragraph. The API has no biography, so it states only what the
/// contract holds: name, specialty and the department with its description.
String aboutDoctor(Doctor doctor, Department? department) {
  final specialty = doctor.specialty.toLowerCase();
  final buffer = StringBuffer('${doctor.name} is a $specialty specialist');
  if (department != null) {
    buffer.write(' in the ${department.name} department');
  }
  buffer.write('.');
  final description = department?.description?.trim();
  if (description != null && description.isNotEmpty) {
    buffer.write(' $description');
  }
  return buffer.toString();
}
