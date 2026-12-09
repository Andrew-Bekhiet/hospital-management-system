// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'appointment_doctor.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AppointmentDoctor _$AppointmentDoctorFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AppointmentDoctor', json, ($checkedConvert) {
      final val = AppointmentDoctor(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        name: $checkedConvert('name', (v) => v as String),
        specialty: $checkedConvert('specialty', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$AppointmentDoctorToJson(AppointmentDoctor instance) =>
    <String, dynamic>{
      'id': instance.id,
      'name': instance.name,
      'specialty': instance.specialty,
    };
