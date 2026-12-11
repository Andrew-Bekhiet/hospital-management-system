// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'queue_ticket.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

QueueTicket _$QueueTicketFromJson(Map<String, dynamic> json) => $checkedCreate(
  'QueueTicket',
  json,
  ($checkedConvert) {
    final val = QueueTicket(
      id: $checkedConvert('id', (v) => (v as num).toInt()),
      queueNumber: $checkedConvert('queue_number', (v) => (v as num).toInt()),
      status: $checkedConvert(
        'status',
        (v) => $enumDecode(_$QueueTicketStatusEnumMap, v),
      ),
      estimatedWaitMinutes: $checkedConvert(
        'estimated_wait_minutes',
        (v) => (v as num).toInt(),
      ),
      doctorName: $checkedConvert('doctor_name', (v) => v as String),
      position: $checkedConvert('position', (v) => (v as num?)?.toInt()),
    );
    return val;
  },
  fieldKeyMap: const {
    'queueNumber': 'queue_number',
    'estimatedWaitMinutes': 'estimated_wait_minutes',
    'doctorName': 'doctor_name',
  },
);

Map<String, dynamic> _$QueueTicketToJson(QueueTicket instance) =>
    <String, dynamic>{
      'id': instance.id,
      'queue_number': instance.queueNumber,
      'status': _$QueueTicketStatusEnumMap[instance.status]!,
      'estimated_wait_minutes': instance.estimatedWaitMinutes,
      'doctor_name': instance.doctorName,
      'position': instance.position,
    };

const _$QueueTicketStatusEnumMap = {
  QueueTicketStatus.waiting: 'waiting',
  QueueTicketStatus.called: 'called',
};
