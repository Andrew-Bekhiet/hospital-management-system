// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'profile_update.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_ProfileUpdate _$ProfileUpdateFromJson(Map<String, dynamic> json) =>
    $checkedCreate('_ProfileUpdate', json, ($checkedConvert) {
      final val = _ProfileUpdate(
        name: $checkedConvert('name', (v) => v as String),
        phone: $checkedConvert('phone', (v) => v as String),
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

Map<String, dynamic> _$ProfileUpdateToJson(_ProfileUpdate instance) =>
    <String, dynamic>{
      'name': instance.name,
      'phone': instance.phone,
      'address': instance.address,
      'emergency_contact': instance.emergencyContact?.toJson(),
    };
