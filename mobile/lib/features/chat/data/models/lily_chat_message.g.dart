// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'lily_chat_message.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

LilyChatMessage _$LilyChatMessageFromJson(Map<String, dynamic> json) =>
    $checkedCreate('LilyChatMessage', json, ($checkedConvert) {
      final val = LilyChatMessage(
        role: $checkedConvert(
          'role',
          (v) => $enumDecode(_$ChatSenderRoleEnumMap, v),
        ),
        text: $checkedConvert('text', (v) => v as String),
        clarifying: $checkedConvert('clarifying', (v) => v as bool?),
      );
      return val;
    });

Map<String, dynamic> _$LilyChatMessageToJson(LilyChatMessage instance) =>
    <String, dynamic>{
      'role': _$ChatSenderRoleEnumMap[instance.role]!,
      'text': instance.text,
      'clarifying': ?instance.clarifying,
    };

const _$ChatSenderRoleEnumMap = {
  ChatSenderRole.user: 'user',
  ChatSenderRole.lily: 'lily',
};
