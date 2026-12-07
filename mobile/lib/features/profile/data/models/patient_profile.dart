import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/profile/data/models/emergency_contact.dart';

part 'patient_profile.freezed.dart';
part 'patient_profile.g.dart';

@freezed
abstract class PatientProfile with _$PatientProfile {
  const factory({
    required int id,
    required String name,
    required String email,
    required String phone,
    String? address,
    EmergencyContact? emergencyContact,
  }) = _PatientProfile;

  factory fromJson(Map<String, Object?> json) => _$PatientProfileFromJson(json);
}
