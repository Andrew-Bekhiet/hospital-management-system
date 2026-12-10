// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'doctor_slots.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

DoctorSlots _$DoctorSlotsFromJson(Map<String, dynamic> json) =>
    $checkedCreate('DoctorSlots', json, ($checkedConvert) {
      final val = DoctorSlots(
        doctorId: $checkedConvert('doctor_id', (v) => (v as num).toInt()),
        date: $checkedConvert('date', (v) => v as String),
        timezone: $checkedConvert('timezone', (v) => v as String),
        slots: $checkedConvert(
          'slots',
          (v) => (v as List<dynamic>)
              .map((e) => AppointmentSlot.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    }, fieldKeyMap: const {'doctorId': 'doctor_id'});

Map<String, dynamic> _$DoctorSlotsToJson(DoctorSlots instance) =>
    <String, dynamic>{
      'doctor_id': instance.doctorId,
      'date': instance.date,
      'timezone': instance.timezone,
      'slots': instance.slots.map((e) => e.toJson()).toList(),
    };
