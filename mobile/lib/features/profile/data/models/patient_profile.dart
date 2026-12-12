import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/profile/data/models/emergency_contact.dart';
import 'package:hms_mobile/features/profile/data/models/gender.dart';

part 'patient_profile.freezed.dart';
part 'patient_profile.g.dart';

@freezed
@JsonSerializable()
class const PatientProfile({
  required final int id,
  required final String name,
  required final String email,
  required final String phone,
  final Gender? gender,
  final String? address,
  final EmergencyContact? emergencyContact,
}) with _$PatientProfile {
  factory fromJson(Map<String, Object?> json) => _$PatientProfileFromJson(json);

  Map<String, Object?> toJson() => _$PatientProfileToJson(this);
}
