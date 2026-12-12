// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'lily_chat_request.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$LilyChatRequest {


/// Create a copy of LilyChatRequest
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$LilyChatRequestCopyWith<LilyChatRequest> get copyWith => _$LilyChatRequestCopyWithImpl<LilyChatRequest>(this as LilyChatRequest, _$identity);



@override
bool operator ==(Object other) {
  final _this = this as LilyChatRequest;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is LilyChatRequest&&(identical(other.message, _this.message) || other.message == _this.message)&&const DeepCollectionEquality().equals(other.history, _this.history));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as LilyChatRequest;
  return Object.hash(runtimeType,_this.message,const DeepCollectionEquality().hash(_this.history));
}

@override
String toString() {
  final _this = this as LilyChatRequest;
  return 'LilyChatRequest(message: ${_this.message}, history: ${_this.history})';
}


}

/// @nodoc
abstract mixin class $LilyChatRequestCopyWith<$Res>  {
  factory $LilyChatRequestCopyWith(LilyChatRequest value, $Res Function(LilyChatRequest) _then) = _$LilyChatRequestCopyWithImpl;
@useResult
$Res call({
 String message, List<LilyChatMessage>? history
});




}
/// @nodoc
class _$LilyChatRequestCopyWithImpl<$Res>
    implements $LilyChatRequestCopyWith<$Res> {
  _$LilyChatRequestCopyWithImpl(this._self, this._then);

  final LilyChatRequest _self;
  final $Res Function(LilyChatRequest) _then;

/// Create a copy of LilyChatRequest
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? message = null,Object? history = freezed,}) {
  return _then(LilyChatRequest(
message: null == message ? _self.message : message // ignore: cast_nullable_to_non_nullable
as String,history: freezed == history ? _self.history : history // ignore: cast_nullable_to_non_nullable
as List<LilyChatMessage>?,
  ));
}

}


/// Adds pattern-matching-related methods to [LilyChatRequest].
extension LilyChatRequestPatterns on LilyChatRequest {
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
