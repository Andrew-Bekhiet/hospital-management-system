import 'package:freezed_annotation/freezed_annotation.dart';

part 'doctor.freezed.dart';
part 'doctor.g.dart';

@freezed
@JsonSerializable()
class const Doctor({required final int id, required final String name})
    with _$Doctor {
  factory fromJson(Map<String, Object?> json) => _$DoctorFromJson(json);

  Map<String, Object?> toJson() => _$DoctorToJson(this);
}
