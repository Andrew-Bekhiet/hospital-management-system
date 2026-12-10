import 'package:freezed_annotation/freezed_annotation.dart';

part 'new_appointment.freezed.dart';
part 'new_appointment.g.dart';

/// The booking request. A patient token books for itself, so the API ignores
/// `patient_id`; only the doctor and the chosen slot are sent.
@freezed
@JsonSerializable()
class const NewAppointment({
  required final int doctorId,
  required final DateTime startsAt,
  final String? reason,
}) with _$NewAppointment {
  factory fromJson(Map<String, Object?> json) => _$NewAppointmentFromJson(json);

  Map<String, Object?> toJson() => _$NewAppointmentToJson(this);
}
