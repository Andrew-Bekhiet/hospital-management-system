// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'appointment.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

Appointment _$AppointmentFromJson(Map<String, dynamic> json) =>
    $checkedCreate('Appointment', json, ($checkedConvert) {
      final val = Appointment(
        id: $checkedConvert('id', (v) => (v as num).toInt()),
        doctor: $checkedConvert(
          'doctor',
          (v) => AppointmentDoctor.fromJson(v as Map<String, dynamic>),
        ),
        startsAt: $checkedConvert(
          'starts_at',
          (v) => DateTime.parse(v as String),
        ),
        status: $checkedConvert(
          'status',
          (v) => $enumDecode(_$AppointmentStatusEnumMap, v),
        ),
      );
      return val;
    }, fieldKeyMap: const {'startsAt': 'starts_at'});

Map<String, dynamic> _$AppointmentToJson(Appointment instance) =>
    <String, dynamic>{
      'id': instance.id,
      'doctor': instance.doctor.toJson(),
      'starts_at': instance.startsAt.toIso8601String(),
      'status': _$AppointmentStatusEnumMap[instance.status]!,
    };

const _$AppointmentStatusEnumMap = {
  AppointmentStatus.pending: 'pending',
  AppointmentStatus.confirmed: 'confirmed',
  AppointmentStatus.checkedIn: 'checked_in',
  AppointmentStatus.inProgress: 'in_progress',
  AppointmentStatus.completed: 'completed',
  AppointmentStatus.cancelled: 'cancelled',
  AppointmentStatus.noShow: 'no_show',
};
