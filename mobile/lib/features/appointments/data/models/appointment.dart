import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment_doctor.dart';

part 'appointment.freezed.dart';
part 'appointment.g.dart';

@JsonEnum(fieldRename: FieldRename.snake)
enum AppointmentStatus {
  pending,
  confirmed,
  checkedIn,
  inProgress,
  completed,
  cancelled,
  noShow,
}

/// A booked visit. The backend decides whether it can still be cancelled.
@freezed
@JsonSerializable()
class const Appointment({
  required final int id,
  required final AppointmentDoctor doctor,
  required final DateTime startsAt,
  required final AppointmentStatus status,
}) with _$Appointment {
  factory fromJson(Map<String, Object?> json) => _$AppointmentFromJson(json);

  Map<String, Object?> toJson() => _$AppointmentToJson(this);
}
