import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/profile/data/models/emergency_contact.dart';

part 'profile_update.freezed.dart';
part 'profile_update.g.dart';

/// The body of `PATCH /patients/me`. It always carries every editable field,
/// so a null clears it on the backend.
@freezed
@JsonSerializable()
class const ProfileUpdate({
  required final String name,
  required final String phone,
  required final String? address,
  required final EmergencyContact? emergencyContact,
}) with _$ProfileUpdate {
  factory fromJson(Map<String, Object?> json) => _$ProfileUpdateFromJson(json);

  Map<String, Object?> toJson() => _$ProfileUpdateToJson(this);
}
