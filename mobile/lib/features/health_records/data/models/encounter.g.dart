// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'encounter.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Encounter _$EncounterFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Encounter', json, ($checkedConvert) {
      final val = Encounter(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        visitDate: $checkedConvert(
          'visit_date',
          (v) => DateTime.parse(v as String),
        ),
        doctor: $checkedConvert(
          'doctor',
          (v) => Doctor.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    }, fieldKeyMap: const {'visitDate': 'visit_date'});

Map<String, dynamic> _$EncounterToJson(Encounter instance) => <String, dynamic>{
  'id': instance.id,
  'visit_date': instance.visitDate.toIso8601String(),
  'doctor': instance.doctor.toJson(),
};
