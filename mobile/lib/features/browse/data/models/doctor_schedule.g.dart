// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'doctor_schedule.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DoctorSchedule _$DoctorScheduleFromJson(Map<String, dynamic> json) =>
    $checkedCreate(
      'DoctorSchedule',
      json,
      ($checkedConvert) {
        final val = DoctorSchedule(
          id: $checkedConvert('id', (v) => (v as num).toInt()),
          dayOfWeek: $checkedConvert('day_of_week', (v) => (v as num).toInt()),
          dayName: $checkedConvert('day_name', (v) => v as String),
          startTime: $checkedConvert('start_time', (v) => v as String),
          endTime: $checkedConvert('end_time', (v) => v as String),
          slotMinutes: $checkedConvert(
            'slot_minutes',
            (v) => (v as num).toInt(),
          ),
          validFrom: $checkedConvert('valid_from', (v) => v as String),
          isActive: $checkedConvert('is_active', (v) => v as bool),
          validTo: $checkedConvert('valid_to', (v) => v as String?),
        );
        return val;
      },
      fieldKeyMap: const {
        'dayOfWeek': 'day_of_week',
        'dayName': 'day_name',
        'startTime': 'start_time',
        'endTime': 'end_time',
        'slotMinutes': 'slot_minutes',
        'validFrom': 'valid_from',
        'isActive': 'is_active',
        'validTo': 'valid_to',
      },
    );

Map<String, dynamic> _$DoctorScheduleToJson(DoctorSchedule instance) =>
    <String, dynamic>{
      'id': instance.id,
      'day_of_week': instance.dayOfWeek,
      'day_name': instance.dayName,
      'start_time': instance.startTime,
      'end_time': instance.endTime,
      'slot_minutes': instance.slotMinutes,
      'valid_from': instance.validFrom,
      'is_active': instance.isActive,
      'valid_to': instance.validTo,
    };
