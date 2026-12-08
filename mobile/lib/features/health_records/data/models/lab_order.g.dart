// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'lab_order.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LabOrder _$LabOrderFromJson(Map<String, dynamic> json) =>
    $checkedCreate('LabOrder', json, ($checkedConvert) {
      final val = LabOrder(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        testName: $checkedConvert('test_name', (v) => v as String),
        orderedOn: $checkedConvert(
          'ordered_on',
          (v) => DateTime.parse(v as String),
        ),
        doctor: $checkedConvert(
          'doctor',
          (v) => Doctor.fromJson(v as Map<String, dynamic>),
        ),
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(_$LabOrderStatusEnumMap, v),
        ),
        result: $checkedConvert(
          'result',
          (v) =>
              v == null ? null : LabResult.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    }, fieldKeyMap: const {'testName': 'test_name', 'orderedOn': 'ordered_on'});

Map<String, dynamic> _$LabOrderToJson(LabOrder instance) => <String, dynamic>{
  'id': instance.id,
  'test_name': instance.testName,
  'ordered_on': instance.orderedOn.toIso8601String(),
  'doctor': instance.doctor.toJson(),
  'status': _$LabOrderStatusEnumMap[instance.status]!,
  'result': instance.result?.toJson(),
};

const _$LabOrderStatusEnumMap = {
  LabOrderStatus.pending: 'pending',
  LabOrderStatus.inProgress: 'in_progress',
  LabOrderStatus.readyForReview: 'ready_for_review',
  LabOrderStatus.released: 'released',
};
