import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/health_records/data/models/doctor.dart';

part 'encounter.freezed.dart';
part 'encounter.g.dart';

/// One past visit. Its clinical content lives only in the record PDF, and
/// [recordFileName] is null until the doctor uploads one.
@freezed
@JsonSerializable()
class const Encounter({
  required final int id,
  required final DateTime visitDate,
  required final Doctor doctor,
  final String? recordFileName,
}) with _$Encounter {
  factory fromJson(Map<String, Object?> json) => _$EncounterFromJson(json);

  Map<String, Object?> toJson() => _$EncounterToJson(this);
}
