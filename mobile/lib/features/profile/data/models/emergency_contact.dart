import 'package:freezed_annotation/freezed_annotation.dart';

part 'emergency_contact.freezed.dart';
part 'emergency_contact.g.dart';

@freezed
@JsonSerializable()
class const EmergencyContact({
  required final String name,
  required final String relationship,
  required final String phone,
}) with _$EmergencyContact {
  factory fromJson(Map<String, Object?> json) =>
      _$EmergencyContactFromJson(json);

  Map<String, Object?> toJson() => _$EmergencyContactToJson(this);
}
