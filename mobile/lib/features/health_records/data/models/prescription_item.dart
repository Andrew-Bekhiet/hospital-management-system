import 'package:freezed_annotation/freezed_annotation.dart';

part 'prescription_item.freezed.dart';
part 'prescription_item.g.dart';

@freezed
@JsonSerializable()
class const PrescriptionItem({
  required final String medication,
  required final String dosage,
  required final String instructions,
}) with _$PrescriptionItem {
  factory fromJson(Map<String, Object?> json) =>
      _$PrescriptionItemFromJson(json);

  Map<String, Object?> toJson() => _$PrescriptionItemToJson(this);
}
