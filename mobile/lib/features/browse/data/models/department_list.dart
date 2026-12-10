import 'package:freezed_annotation/freezed_annotation.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';

part 'department_list.freezed.dart';
part 'department_list.g.dart';

/// The `GET /departments` envelope: the contract wraps the directory.
@freezed
@JsonSerializable()
class const DepartmentList({required final List<Department> departments})
    with _$DepartmentList {
  factory fromJson(Map<String, Object?> json) => _$DepartmentListFromJson(json);

  Map<String, Object?> toJson() => _$DepartmentListToJson(this);
}
