// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'department_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DepartmentList _$DepartmentListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DepartmentList', json, ($checkedConvert) {
      final val = DepartmentList(
        departments: $checkedConvert(
          'departments',
          (v) => (v as List<dynamic>)
              .map((e) => Department.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DepartmentListToJson(DepartmentList instance) =>
    <String, dynamic>{
      'departments': instance.departments.map((e) => e.toJson()).toList(),
    };
