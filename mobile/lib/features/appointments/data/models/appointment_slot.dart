import 'package:freezed_annotation/freezed_annotation.dart';

part 'appointment_slot.freezed.dart';
part 'appointment_slot.g.dart';

/// One free bookable slot the doctor still has on a date.
@freezed
@JsonSerializable()
class const AppointmentSlot({
  required final DateTime startsAt,
  required final DateTime endsAt,
  required final int slotMinutes,
}) with _$AppointmentSlot {
  factory fromJson(Map<String, Object?> json) =>
      _$AppointmentSlotFromJson(json);

  Map<String, Object?> toJson() => _$AppointmentSlotToJson(this);
}
