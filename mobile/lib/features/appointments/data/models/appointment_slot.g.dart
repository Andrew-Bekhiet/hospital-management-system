// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'appointment_slot.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AppointmentSlot _$AppointmentSlotFromJson(
  Map<String, dynamic> json,
) => $checkedCreate(
  'AppointmentSlot',
  json,
  ($checkedConvert) {
    final val = AppointmentSlot(
      startsAt: $checkedConvert(
        'starts_at',
        (v) => DateTime.parse(v as String),
      ),
      endsAt: $checkedConvert('ends_at', (v) => DateTime.parse(v as String)),
      slotMinutes: $checkedConvert('slot_minutes', (v) => (v as num).toInt()),
    );
    return val;
  },
  fieldKeyMap: const {
    'startsAt': 'starts_at',
    'endsAt': 'ends_at',
    'slotMinutes': 'slot_minutes',
  },
);

Map<String, dynamic> _$AppointmentSlotToJson(AppointmentSlot instance) =>
    <String, dynamic>{
      'starts_at': instance.startsAt.toIso8601String(),
      'ends_at': instance.endsAt.toIso8601String(),
      'slot_minutes': instance.slotMinutes,
    };
