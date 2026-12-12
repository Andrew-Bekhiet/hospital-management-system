// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'profile_update.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ProfileUpdate _$ProfileUpdateFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ProfileUpdate', json, ($checkedConvert) {
      final val = ProfileUpdate(
        name: $checkedConvert('name', (v) => v as String),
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

Map<String, dynamic> _$ProfileUpdateToJson(ProfileUpdate instance) =>
    <String, dynamic>{
      'name': instance.name,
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
