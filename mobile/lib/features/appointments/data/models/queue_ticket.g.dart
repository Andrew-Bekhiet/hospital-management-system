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
      queueNumber: $checkedConvert('queue_number', (v) => (v as num).toInt()),
      status: $checkedConvert(
        'status',
        (v) => $enumDecode(_$QueueTicketStatusEnumMap, v),
      ),
      estimatedWaitMinutes: $checkedConvert(
        'estimated_wait_minutes',
        (v) => (v as num).toInt(),
      ),
    );
    return val;
  },
  fieldKeyMap: const {
    'queueNumber': 'queue_number',
    'estimatedWaitMinutes': 'estimated_wait_minutes',
  },
);

Map<String, dynamic> _$QueueTicketToJson(QueueTicket instance) =>
    <String, dynamic>{
      'queue_number': instance.queueNumber,
      'status': _$QueueTicketStatusEnumMap[instance.status]!,
      'estimated_wait_minutes': instance.estimatedWaitMinutes,
    };

const _$QueueTicketStatusEnumMap = {
  QueueTicketStatus.waiting: 'waiting',
  QueueTicketStatus.checkedIn: 'checked_in',
  QueueTicketStatus.called: 'called',
};
