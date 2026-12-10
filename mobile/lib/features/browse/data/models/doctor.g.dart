// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'doctor.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Doctor _$DoctorFromJson(Map<String, dynamic> json) => $checkedCreate(
  'Doctor',
  json,
  ($checkedConvert) {
    final val = Doctor(
      id: $checkedConvert('id', (v) => (v as num).toInt()),
      name: $checkedConvert('name', (v) => v as String),
      email: $checkedConvert('email', (v) => v as String),
      specialty: $checkedConvert('specialty', (v) => v as String),
      workingDays: $checkedConvert(
        'working_days',
        (v) => (v as List<dynamic>).map((e) => (e as num).toInt()).toList(),
      ),
      schedules: $checkedConvert(
        'schedules',
        (v) => (v as List<dynamic>)
            .map((e) => DoctorSchedule.fromJson(e as Map<String, dynamic>))
            .toList(),
      ),
      phone: $checkedConvert('phone', (v) => v as String?),
      gender: $checkedConvert('gender', (v) => v as String?),
      licenseNumber: $checkedConvert('license_number', (v) => v as String?),
      department: $checkedConvert(
        'department',
        (v) => v == null
            ? null
            : DoctorDepartment.fromJson(v as Map<String, dynamic>),
      ),
    );
    return val;
  },
  fieldKeyMap: const {
    'workingDays': 'working_days',
    'licenseNumber': 'license_number',
  },
);

Map<String, dynamic> _$DoctorToJson(Doctor instance) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'email': instance.email,
  'specialty': instance.specialty,
  'working_days': instance.workingDays,
  'schedules': instance.schedules.map((e) => e.toJson()).toList(),
  'phone': instance.phone,
  'gender': instance.gender,
  'license_number': instance.licenseNumber,
  'department': instance.department?.toJson(),
};
