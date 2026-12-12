// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'lab_result.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LabResult _$LabResultFromJson(Map<String, dynamic> json) => $checkedCreate(
  'LabResult',
  json,
  ($checkedConvert) {
    final val = LabResult(
      releasedOn: $checkedConvert(
        'released_on',
        (v) => DateTime.parse(v as String),
      ),
      fileName: $checkedConvert('file_name', (v) => v as String),
    );
    return val;
  },
  fieldKeyMap: const {'releasedOn': 'released_on', 'fileName': 'file_name'},
);

Map<String, dynamic> _$LabResultToJson(LabResult instance) => <String, dynamic>{
  'released_on': instance.releasedOn.toIso8601String(),
  'file_name': instance.fileName,
};
