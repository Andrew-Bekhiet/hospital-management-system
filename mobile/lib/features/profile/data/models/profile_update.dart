import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/profile/data/models/emergency_contact.dart';

part 'profile_update.freezed.dart';
part 'profile_update.g.dart';

/// The body of `PATCH /patients/me`. It always carries every editable field,
/// so a null clears it on the backend.
@freezed
abstract class ProfileUpdate with _$ProfileUpdate {
  const factory({
    required String name,
    required String phone,
    required String? address,
    required EmergencyContact? emergencyContact,
  }) = _ProfileUpdate;

  factory fromJson(Map<String, Object?> json) => _$ProfileUpdateFromJson(json);
}
