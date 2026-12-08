// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'patient_notification.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PatientNotification _$PatientNotificationFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PatientNotification', json, ($checkedConvert) {
      final val = PatientNotification(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(_$NotificationTypeEnumMap, v),
        ),
        title: $checkedConvert('title', (v) => v as String),
        body: $checkedConvert('body', (v) => v as String),
        createdAt: $checkedConvert(
          'created_at',
          (v) => DateTime.parse(v as String),
        ),
        isRead: $checkedConvert('is_read', (v) => v as bool),
      );
      return val;
    }, fieldKeyMap: const {'createdAt': 'created_at', 'isRead': 'is_read'});

Map<String, dynamic> _$PatientNotificationToJson(
  PatientNotification instance,
) => <String, dynamic>{
  'id': instance.id,
  'type': _$NotificationTypeEnumMap[instance.type]!,
  'title': instance.title,
  'body': instance.body,
  'created_at': instance.createdAt.toIso8601String(),
  'is_read': instance.isRead,
};

const _$NotificationTypeEnumMap = {
  NotificationType.booking: 'booking',
  NotificationType.labResult: 'lab_result',
};
