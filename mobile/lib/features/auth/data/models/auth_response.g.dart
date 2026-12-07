// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'auth_response.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_AuthResponse _$AuthResponseFromJson(Map<String, dynamic> json) =>
    $checkedCreate('_AuthResponse', json, ($checkedConvert) {
      final val = _AuthResponse(
        accessToken: $checkedConvert('access_token', (v) => v as String),
        user: $checkedConvert(
          'user',
          (v) => AuthUser.fromJson(v as Map<String, dynamic>),
        ),
      );
      return val;
    }, fieldKeyMap: const {'accessToken': 'access_token'});

Map<String, dynamic> _$AuthResponseToJson(_AuthResponse instance) =>
    <String, dynamic>{
      'access_token': instance.accessToken,
      'user': instance.user.toJson(),
    };
