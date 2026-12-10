import 'package:freezed_annotation/freezed_annotation.dart';

part 'department.freezed.dart';
part 'department.g.dart';

/// One hospital department, as the directory endpoint returns it.
@freezed
@JsonSerializable()
class const Department({
  required final int id,
  required final String code,
  required final String name,
  required final bool isActive,
  final String? description,
  final String? phone,
}) with _$Department {
  factory fromJson(Map<String, Object?> json) => _$DepartmentFromJson(json);

  Map<String, Object?> toJson() => _$DepartmentToJson(this);
}
