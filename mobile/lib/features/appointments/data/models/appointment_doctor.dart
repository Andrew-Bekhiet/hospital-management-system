import 'package:freezed_annotation/freezed_annotation.dart';

part 'appointment_doctor.freezed.dart';
part 'appointment_doctor.g.dart';

@freezed
@JsonSerializable()
class const AppointmentDoctor({
  required final int id,
  required final String name,
  required final String specialty,
}) with _$AppointmentDoctor {
  factory fromJson(Map<String, Object?> json) =>
      _$AppointmentDoctorFromJson(json);

  Map<String, Object?> toJson() => _$AppointmentDoctorToJson(this);
}
