// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'doctor_department.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DoctorDepartment _$DoctorDepartmentFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DoctorDepartment', json, ($checkedConvert) {
      final val = DoctorDepartment(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        code: $checkedConvert('code', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$DoctorDepartmentToJson(DoctorDepartment instance) =>
    <String, dynamic>{
      'id': instance.id,
      'code': instance.code,
      'name': instance.name,
    };
