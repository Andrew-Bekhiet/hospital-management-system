import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/health_records/data/models/doctor.dart';
import 'package:hms_mobile/features/health_records/data/models/lab_result.dart';

part 'lab_order.freezed.dart';
part 'lab_order.g.dart';

@JsonEnum(fieldRename: FieldRename.snake)
enum LabOrderStatus { pending, inProgress, readyForReview, released }

/// A test the doctor requested. The API sends [result] only once the
/// doctor has released it.
@freezed
@JsonSerializable()
class const LabOrder({
  required final int id,
  required final String testName,
  required final DateTime orderedOn,
  required final Doctor doctor,
  required final LabOrderStatus status,
  final LabResult? result,
}) with _$LabOrder {
  factory fromJson(Map<String, Object?> json) => _$LabOrderFromJson(json);

  Map<String, Object?> toJson() => _$LabOrderToJson(this);
}
