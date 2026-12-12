import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/health_records/data/models/encounter.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_order.dart';
import 'package:hms_mobile/features/health_records/data/models/prescription.dart';

part 'medical_summary.freezed.dart';
part 'medical_summary.g.dart';

/// Everything the health records tabs show, sent by the backend in one
/// payload.
@freezed
@JsonSerializable()
class const MedicalSummary({
  required final List<Encounter> encounters,
  required final List<Prescription> prescriptions,
  required final List<LabOrder> labOrders,
}) with _$MedicalSummary {
  factory fromJson(Map<String, Object?> json) => _$MedicalSummaryFromJson(json);

  Map<String, Object?> toJson() => _$MedicalSummaryToJson(this);
}
