// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'lily_chat_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LilyChatResponse _$LilyChatResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate(
      'LilyChatResponse',
      json,
      ($checkedConvert) {
        final val = LilyChatResponse(
          reply: $checkedConvert('reply', (v) => v as String),
          needsClarification: $checkedConvert(
            'needs_clarification',
            (v) => v as bool,
          ),
          isEmergency: $checkedConvert('is_emergency', (v) => v as bool),
          department: $checkedConvert('department', (v) => v as String?),
          erPhone: $checkedConvert('er_phone', (v) => v as String?),
          ambulancePhone: $checkedConvert(
            'ambulance_phone',
            (v) => v as String?,
          ),
        );
        return val;
      },
      fieldKeyMap: const {
        'needsClarification': 'needs_clarification',
        'isEmergency': 'is_emergency',
        'erPhone': 'er_phone',
        'ambulancePhone': 'ambulance_phone',
      },
    );

Map<String, dynamic> _$LilyChatResponseToJson(LilyChatResponse instance) =>
    <String, dynamic>{
      'reply': instance.reply,
      'needs_clarification': instance.needsClarification,
      'is_emergency': instance.isEmergency,
      'department': instance.department,
      'er_phone': instance.erPhone,
      'ambulance_phone': instance.ambulancePhone,
    };
