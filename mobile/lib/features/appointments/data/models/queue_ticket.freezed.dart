// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'queue_ticket.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$QueueTicket {


/// Create a copy of QueueTicket
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$QueueTicketCopyWith<QueueTicket> get copyWith => _$QueueTicketCopyWithImpl<QueueTicket>(this as QueueTicket, _$identity);



@override
bool operator ==(Object other) {
  final _this = this as QueueTicket;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is QueueTicket&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.queueNumber, _this.queueNumber) || other.queueNumber == _this.queueNumber)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.estimatedWaitMinutes, _this.estimatedWaitMinutes) || other.estimatedWaitMinutes == _this.estimatedWaitMinutes)&&(identical(other.doctorName, _this.doctorName) || other.doctorName == _this.doctorName)&&(identical(other.position, _this.position) || other.position == _this.position));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as QueueTicket;
  return Object.hash(runtimeType,_this.id,_this.queueNumber,_this.status,_this.estimatedWaitMinutes,_this.doctorName,_this.position);
}

@override
String toString() {
  final _this = this as QueueTicket;
  return 'QueueTicket(id: ${_this.id}, queueNumber: ${_this.queueNumber}, status: ${_this.status}, estimatedWaitMinutes: ${_this.estimatedWaitMinutes}, doctorName: ${_this.doctorName}, position: ${_this.position})';
}


}

/// @nodoc
abstract mixin class $QueueTicketCopyWith<$Res>  {
  factory $QueueTicketCopyWith(QueueTicket value, $Res Function(QueueTicket) _then) = _$QueueTicketCopyWithImpl;
@useResult
$Res call({
 int id, int queueNumber, QueueTicketStatus status, int estimatedWaitMinutes, String doctorName, int? position
});




}
/// @nodoc
class _$QueueTicketCopyWithImpl<$Res>
    implements $QueueTicketCopyWith<$Res> {
  _$QueueTicketCopyWithImpl(this._self, this._then);

  final QueueTicket _self;
  final $Res Function(QueueTicket) _then;

/// Create a copy of QueueTicket
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? queueNumber = null,Object? status = null,Object? estimatedWaitMinutes = null,Object? doctorName = null,Object? position = freezed,}) {
  return _then(QueueTicket(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,queueNumber: null == queueNumber ? _self.queueNumber : queueNumber // ignore: cast_nullable_to_non_nullable
as int,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as QueueTicketStatus,estimatedWaitMinutes: null == estimatedWaitMinutes ? _self.estimatedWaitMinutes : estimatedWaitMinutes // ignore: cast_nullable_to_non_nullable
as int,doctorName: null == doctorName ? _self.doctorName : doctorName // ignore: cast_nullable_to_non_nullable
as String,position: freezed == position ? _self.position : position // ignore: cast_nullable_to_non_nullable
as int?,
  ));
}

}


/// Adds pattern-matching-related methods to [QueueTicket].
extension QueueTicketPatterns on QueueTicket {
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
