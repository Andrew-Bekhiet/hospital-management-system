import 'package:freezed_annotation/freezed_annotation.dart';

part 'lab_result.freezed.dart';
part 'lab_result.g.dart';

/// A released result. Its values live only in the result PDF.
@freezed
@JsonSerializable()
class const LabResult({
  required final DateTime releasedOn,
  required final String fileName,
}) with _$LabResult {
  factory fromJson(Map<String, Object?> json) => _$LabResultFromJson(json);

  Map<String, Object?> toJson() => _$LabResultToJson(this);
}
