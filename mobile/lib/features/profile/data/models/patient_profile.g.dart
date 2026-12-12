// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'patient_profile.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PatientProfile _$PatientProfileFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PatientProfile', json, ($checkedConvert) {
      final val = PatientProfile(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        name: $checkedConvert('name', (v) => v as String),
        email: $checkedConvert('email', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
        gender: $checkedConvert(
          'gender',
          (v) => $enumDecodeNullable(_$GenderEnumMap, v),
        ),
        address: $checkedConvert('address', (v) => v as String?),
        emergencyContact: $checkedConvert(
          'emergency_contact',
          (v) => v == null
              ? null
              : EmergencyContact.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    }, fieldKeyMap: const {'emergencyContact': 'emergency_contact'});

Map<String, dynamic> _$PatientProfileToJson(PatientProfile instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'email': instance.email,
      'phone': instance.phone,
      'gender': _$GenderEnumMap[instance.gender],
      'address': instance.address,
      'emergency_contact': instance.emergencyContact?.toJson(),
    };

const _$GenderEnumMap = {
  Gender.female: 'female',
  Gender.male: 'male',
  Gender.other: 'other',
  Gender.unknown: 'unknown',
};
