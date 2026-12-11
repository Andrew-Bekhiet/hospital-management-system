// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reschedule_request.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RescheduleRequest _$RescheduleRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RescheduleRequest', json, ($checkedConvert) {
      final val = RescheduleRequest(
        startsAt: $checkedConvert(
          'starts_at',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    }, fieldKeyMap: const {'startsAt': 'starts_at'});

Map<String, dynamic> _$RescheduleRequestToJson(RescheduleRequest instance) =>
    <String, dynamic>{'starts_at': instance.startsAt.toIso8601String()};
