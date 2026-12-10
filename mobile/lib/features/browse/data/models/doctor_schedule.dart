import 'package:freezed_annotation/freezed_annotation.dart';

part 'doctor_schedule.freezed.dart';
part 'doctor_schedule.g.dart';

/// One recurring weekly availability window. The bookable slots for a day
/// come from `GET /doctors/{id}/slots`, not from this.
@freezed
@JsonSerializable()
class const DoctorSchedule({
  required final int id,
  required final int dayOfWeek,
  required final String dayName,
  required final String startTime,
  required final String endTime,
  required final int slotMinutes,
  required final String validFrom,
  required final bool isActive,
  final String? validTo,
}) with _$DoctorSchedule {
  factory fromJson(Map<String, Object?> json) => _$DoctorScheduleFromJson(json);

  Map<String, Object?> toJson() => _$DoctorScheduleToJson(this);
}
