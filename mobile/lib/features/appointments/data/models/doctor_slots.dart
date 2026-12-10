import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment_slot.dart';

part 'doctor_slots.freezed.dart';
part 'doctor_slots.g.dart';

/// The available slots of one doctor on one date, as the API returns them.
@freezed
@JsonSerializable()
class const DoctorSlots({
  required final int doctorId,
  required final String date,
  required final String timezone,
  required final List<AppointmentSlot> slots,
}) with _$DoctorSlots {
  factory fromJson(Map<String, Object?> json) => _$DoctorSlotsFromJson(json);

  Map<String, Object?> toJson() => _$DoctorSlotsToJson(this);
}
