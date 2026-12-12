// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'lily_chat_request.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LilyChatRequest _$LilyChatRequestFromJson(Map<String, dynamic> json) =>
    $checkedCreate('LilyChatRequest', json, ($checkedConvert) {
      final val = LilyChatRequest(
        message: $checkedConvert('message', (v) => v as String),
        history: $checkedConvert(
          'history',
          (v) => (v as List<dynamic>?)
              ?.map((e) => LilyChatMessage.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$LilyChatRequestToJson(LilyChatRequest instance) =>
    <String, dynamic>{
      'message': instance.message,
      'history': ?instance.history?.map((e) => e.toJson()).toList(),
    };
