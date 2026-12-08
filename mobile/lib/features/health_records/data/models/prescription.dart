import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/health_records/data/models/doctor.dart';
import 'package:hms_mobile/features/health_records/data/models/prescription_item.dart';

part 'prescription.freezed.dart';
part 'prescription.g.dart';

@freezed
@JsonSerializable()
class const Prescription({
  required final int id,
  required final DateTime prescribedOn,
  required final Doctor doctor,
  required final List<PrescriptionItem> items,
}) with _$Prescription {
  factory fromJson(Map<String, Object?> json) => _$PrescriptionFromJson(json);

  Map<String, Object?> toJson() => _$PrescriptionToJson(this);
}
