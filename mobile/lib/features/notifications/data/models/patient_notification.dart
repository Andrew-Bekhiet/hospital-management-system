import 'package:freezed_annotation/freezed_annotation.dart';

part 'patient_notification.freezed.dart';
part 'patient_notification.g.dart';

@JsonEnum(fieldRename: FieldRename.snake)
enum NotificationType { booking, labResult }

@freezed
@JsonSerializable()
class const PatientNotification({
  required final int id,
  required final NotificationType type,
  required final String title,
  required final String body,
  required final DateTime createdAt,
  required final bool isRead,
}) with _$PatientNotification {
  factory fromJson(Map<String, Object?> json) =>
      _$PatientNotificationFromJson(json);

  Map<String, Object?> toJson() => _$PatientNotificationToJson(this);
}
