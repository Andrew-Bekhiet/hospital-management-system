// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'prescription.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Prescription _$PrescriptionFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Prescription', json, ($checkedConvert) {
      final val = Prescription(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        prescribedOn: $checkedConvert(
          'prescribed_on',
          (v) => DateTime.parse(v as String),
        ),
        doctor: $checkedConvert(
          'doctor',
          (v) => Doctor.fromJson(v as Map<String, dynamic>),
        ),
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => PrescriptionItem.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    }, fieldKeyMap: const {'prescribedOn': 'prescribed_on'});

Map<String, dynamic> _$PrescriptionToJson(Prescription instance) =>
    <String, dynamic>{
      'id': instance.id,
      'prescribed_on': instance.prescribedOn.toIso8601String(),
      'doctor': instance.doctor.toJson(),
      'items': instance.items.map((e) => e.toJson()).toList(),
    };
