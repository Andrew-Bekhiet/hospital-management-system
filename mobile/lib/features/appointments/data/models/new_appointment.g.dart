// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'new_appointment.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

NewAppointment _$NewAppointmentFromJson(Map<String, dynamic> json) =>
    $checkedCreate('NewAppointment', json, ($checkedConvert) {
      final val = NewAppointment(
        doctorId: $checkedConvert('doctor_id', (v) => (v as num).toInt()),
        startsAt: $checkedConvert(
          'starts_at',
          (v) => DateTime.parse(v as String),
        ),
        reason: $checkedConvert('reason', (v) => v as String?),
      );
      return val;
    }, fieldKeyMap: const {'doctorId': 'doctor_id', 'startsAt': 'starts_at'});

Map<String, dynamic> _$NewAppointmentToJson(NewAppointment instance) =>
    <String, dynamic>{
      'doctor_id': instance.doctorId,
      'starts_at': instance.startsAt.toIso8601String(),
      'reason': instance.reason,
    };
