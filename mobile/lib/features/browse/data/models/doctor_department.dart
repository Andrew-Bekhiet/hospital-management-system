import 'package:freezed_annotation/freezed_annotation.dart';

part 'doctor_department.freezed.dart';
part 'doctor_department.g.dart';

/// The trimmed department the doctor endpoints embed in a doctor.
@freezed
@JsonSerializable()
class const DoctorDepartment({
  required final int id,
  required final String code,
  required final String name,
}) with _$DoctorDepartment {
  factory fromJson(Map<String, Object?> json) =>
      _$DoctorDepartmentFromJson(json);

  Map<String, Object?> toJson() => _$DoctorDepartmentToJson(this);
}
