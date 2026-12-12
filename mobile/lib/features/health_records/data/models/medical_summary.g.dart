// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'medical_summary.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

MedicalSummary _$MedicalSummaryFromJson(Map<String, dynamic> json) =>
    $checkedCreate('MedicalSummary', json, ($checkedConvert) {
      final val = MedicalSummary(
        encounters: $checkedConvert(
          'encounters',
          (v) => (v as List<dynamic>)
              .map((e) => Encounter.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        prescriptions: $checkedConvert(
          'prescriptions',
          (v) => (v as List<dynamic>)
              .map((e) => Prescription.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
        labOrders: $checkedConvert(
          'lab_orders',
          (v) => (v as List<dynamic>)
              .map((e) => LabOrder.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    }, fieldKeyMap: const {'labOrders': 'lab_orders'});

Map<String, dynamic> _$MedicalSummaryToJson(MedicalSummary instance) =>
    <String, dynamic>{
      'encounters': instance.encounters.map((e) => e.toJson()).toList(),
      'prescriptions': instance.prescriptions.map((e) => e.toJson()).toList(),
      'lab_orders': instance.labOrders.map((e) => e.toJson()).toList(),
    };
