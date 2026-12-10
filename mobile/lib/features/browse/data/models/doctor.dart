import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/browse/data/models/doctor_department.dart';
import 'package:hms_mobile/features/browse/data/models/doctor_schedule.dart';

part 'doctor.freezed.dart';
part 'doctor.g.dart';

/// A doctor in the directory. The API sends no portrait or biography, so the
/// app shows a generated avatar and text built from these fields.
@freezed
@JsonSerializable()
class const Doctor({
  required final int id,
  required final String name,
  required final String email,
  required final String specialty,
  required final List<int> workingDays,
  required final List<DoctorSchedule> schedules,
  final String? phone,
  final String? gender,
  final String? licenseNumber,
  final DoctorDepartment? department,
}) with _$Doctor {
  factory fromJson(Map<String, Object?> json) => _$DoctorFromJson(json);

  Map<String, Object?> toJson() => _$DoctorToJson(this);
}
