// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'doctor_list.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DoctorList _$DoctorListFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DoctorList', json, ($checkedConvert) {
      final val = DoctorList(
        doctors: $checkedConvert(
          'doctors',
          (v) => (v as List<dynamic>)
              .map((e) => Doctor.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$DoctorListToJson(DoctorList instance) =>
    <String, dynamic>{
      'doctors': instance.doctors.map((e) => e.toJson()).toList(),
    };
