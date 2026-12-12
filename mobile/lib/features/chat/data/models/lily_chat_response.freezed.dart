// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'lily_chat_response.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$LilyChatResponse {


/// Create a copy of LilyChatResponse
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$LilyChatResponseCopyWith<LilyChatResponse> get copyWith => _$LilyChatResponseCopyWithImpl<LilyChatResponse>(this as LilyChatResponse, _$identity);



@override
bool operator ==(Object other) {
  final _this = this as LilyChatResponse;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is LilyChatResponse&&(identical(other.reply, _this.reply) || other.reply == _this.reply)&&(identical(other.needsClarification, _this.needsClarification) || other.needsClarification == _this.needsClarification)&&(identical(other.isEmergency, _this.isEmergency) || other.isEmergency == _this.isEmergency)&&(identical(other.department, _this.department) || other.department == _this.department)&&(identical(other.erPhone, _this.erPhone) || other.erPhone == _this.erPhone)&&(identical(other.ambulancePhone, _this.ambulancePhone) || other.ambulancePhone == _this.ambulancePhone));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as LilyChatResponse;
  return Object.hash(runtimeType,_this.reply,_this.needsClarification,_this.isEmergency,_this.department,_this.erPhone,_this.ambulancePhone);
}

@override
String toString() {
  final _this = this as LilyChatResponse;
  return 'LilyChatResponse(reply: ${_this.reply}, needsClarification: ${_this.needsClarification}, isEmergency: ${_this.isEmergency}, department: ${_this.department}, erPhone: ${_this.erPhone}, ambulancePhone: ${_this.ambulancePhone})';
}


}

/// @nodoc
abstract mixin class $LilyChatResponseCopyWith<$Res>  {
  factory $LilyChatResponseCopyWith(LilyChatResponse value, $Res Function(LilyChatResponse) _then) = _$LilyChatResponseCopyWithImpl;
@useResult
$Res call({
 String reply, bool needsClarification, bool isEmergency, String? department, String? erPhone, String? ambulancePhone
});




}
/// @nodoc
class _$LilyChatResponseCopyWithImpl<$Res>
    implements $LilyChatResponseCopyWith<$Res> {
  _$LilyChatResponseCopyWithImpl(this._self, this._then);

  final LilyChatResponse _self;
  final $Res Function(LilyChatResponse) _then;

/// Create a copy of LilyChatResponse
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? reply = null,Object? needsClarification = null,Object? isEmergency = null,Object? department = freezed,Object? erPhone = freezed,Object? ambulancePhone = freezed,}) {
  return _then(LilyChatResponse(
reply: null == reply ? _self.reply : reply // ignore: cast_nullable_to_non_nullable
as String,needsClarification: null == needsClarification ? _self.needsClarification : needsClarification // ignore: cast_nullable_to_non_nullable
as bool,isEmergency: null == isEmergency ? _self.isEmergency : isEmergency // ignore: cast_nullable_to_non_nullable
as bool,department: freezed == department ? _self.department : department // ignore: cast_nullable_to_non_nullable
as String?,erPhone: freezed == erPhone ? _self.erPhone : erPhone // ignore: cast_nullable_to_non_nullable
as String?,ambulancePhone: freezed == ambulancePhone ? _self.ambulancePhone : ambulancePhone // ignore: cast_nullable_to_non_nullable
as String?,
  ));
}

}


/// Adds pattern-matching-related methods to [LilyChatResponse].
extension LilyChatResponsePatterns on LilyChatResponse {
/// A variant of `map` that fallback to returning `orElse`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeMap<TResult extends Object?>({required TResult orElse(),}){
final _that = this;
switch (_that) {
case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// Callbacks receives the raw object, upcasted.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case final Subclass2 value:
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult map<TResult extends Object?>(){
final _that = this;
switch (_that) {
case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `map` that fallback to returning `null`.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case final Subclass value:
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? mapOrNull<TResult extends Object?>(){
final _that = this;
switch (_that) {
case _:
  return null;

}
}
/// A variant of `when` that fallback to an `orElse` callback.
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return orElse();
/// }
/// ```

@optionalTypeArgs TResult maybeWhen<TResult extends Object?>({required TResult orElse(),}) {final _that = this;
switch (_that) {
case _:
  return orElse();

}
}
/// A `switch`-like method, using callbacks.
///
/// As opposed to `map`, this offers destructuring.
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case Subclass2(:final field2):
///     return ...;
/// }
/// ```

@optionalTypeArgs TResult when<TResult extends Object?>() {final _that = this;
switch (_that) {
case _:
  throw StateError('Unexpected subclass');

}
}
/// A variant of `when` that fallback to returning `null`
///
/// It is equivalent to doing:
/// ```dart
/// switch (sealedClass) {
///   case Subclass(:final field):
///     return ...;
///   case _:
///     return null;
/// }
/// ```

@optionalTypeArgs TResult? whenOrNull<TResult extends Object?>() {final _that = this;
switch (_that) {
case _:
  return null;

}
}

}

// dart format on
