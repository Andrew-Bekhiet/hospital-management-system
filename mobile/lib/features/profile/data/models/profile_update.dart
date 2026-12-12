import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/profile/data/models/emergency_contact.dart';
import 'package:hms_mobile/features/profile/data/models/gender.dart';

part 'profile_update.freezed.dart';
part 'profile_update.g.dart';

/// The body of `PATCH /patients/me`. It always carries every editable field,
/// so a null clears it on the backend, except [gender]: the backend keeps the
/// stored one when it is null.
@freezed
@JsonSerializable()
class const ProfileUpdate({
  required final String name,
  required final String phone,
  required final Gender? gender,
  required final String? address,
  required final EmergencyContact? emergencyContact,
}) with _$ProfileUpdate {
  factory fromJson(Map<String, Object?> json) => _$ProfileUpdateFromJson(json);

  Map<String, Object?> toJson() => _$ProfileUpdateToJson(this);
}
