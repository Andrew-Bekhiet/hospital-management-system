import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

part 'doctor_list.freezed.dart';
part 'doctor_list.g.dart';

/// The `GET /doctors` envelope.
@freezed
@JsonSerializable()
class const DoctorList({required final List<Doctor> doctors})
    with _$DoctorList {
  factory fromJson(Map<String, Object?> json) => _$DoctorListFromJson(json);

  Map<String, Object?> toJson() => _$DoctorListToJson(this);
}
