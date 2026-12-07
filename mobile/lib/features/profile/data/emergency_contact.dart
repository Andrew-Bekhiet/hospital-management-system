import 'package:freezed_annotation/freezed_annotation.dart';

part 'emergency_contact.freezed.dart';
part 'emergency_contact.g.dart';

@freezed
abstract class EmergencyContact with _$EmergencyContact {
  const factory({
    required String name,
    required String relationship,
    required String phone,
  }) = _EmergencyContact;

  factory fromJson(Map<String, Object?> json) =>
      _$EmergencyContactFromJson(json);
}
