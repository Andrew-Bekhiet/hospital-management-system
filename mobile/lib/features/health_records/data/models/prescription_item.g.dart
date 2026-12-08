// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'prescription_item.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PrescriptionItem _$PrescriptionItemFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PrescriptionItem', json, ($checkedConvert) {
      final val = PrescriptionItem(
        medication: $checkedConvert('medication', (v) => v as String),
        dosage: $checkedConvert('dosage', (v) => v as String),
        instructions: $checkedConvert('instructions', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$PrescriptionItemToJson(PrescriptionItem instance) =>
    <String, dynamic>{
      'medication': instance.medication,
      'dosage': instance.dosage,
      'instructions': instance.instructions,
    };
