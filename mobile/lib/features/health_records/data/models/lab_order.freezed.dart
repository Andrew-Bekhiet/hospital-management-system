// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'lab_order.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$LabOrder {


/// Create a copy of LabOrder
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$LabOrderCopyWith<LabOrder> get copyWith => _$LabOrderCopyWithImpl<LabOrder>(this as LabOrder, _$identity);



@override
bool operator ==(Object other) {
  final _this = this as LabOrder;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is LabOrder&&(identical(other.id, _this.id) || other.id == _this.id)&&(identical(other.testName, _this.testName) || other.testName == _this.testName)&&(identical(other.orderedOn, _this.orderedOn) || other.orderedOn == _this.orderedOn)&&(identical(other.doctor, _this.doctor) || other.doctor == _this.doctor)&&(identical(other.status, _this.status) || other.status == _this.status)&&(identical(other.result, _this.result) || other.result == _this.result));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as LabOrder;
  return Object.hash(runtimeType,_this.id,_this.testName,_this.orderedOn,_this.doctor,_this.status,_this.result);
}

@override
String toString() {
  final _this = this as LabOrder;
  return 'LabOrder(id: ${_this.id}, testName: ${_this.testName}, orderedOn: ${_this.orderedOn}, doctor: ${_this.doctor}, status: ${_this.status}, result: ${_this.result})';
}


}

/// @nodoc
abstract mixin class $LabOrderCopyWith<$Res>  {
  factory $LabOrderCopyWith(LabOrder value, $Res Function(LabOrder) _then) = _$LabOrderCopyWithImpl;
@useResult
$Res call({
 int id, String testName, DateTime orderedOn, Doctor doctor, LabOrderStatus status, LabResult? result
});


$DoctorCopyWith<$Res> get doctor;$LabResultCopyWith<$Res>? get result;

}
/// @nodoc
class _$LabOrderCopyWithImpl<$Res>
    implements $LabOrderCopyWith<$Res> {
  _$LabOrderCopyWithImpl(this._self, this._then);

  final LabOrder _self;
  final $Res Function(LabOrder) _then;

/// Create a copy of LabOrder
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? id = null,Object? testName = null,Object? orderedOn = null,Object? doctor = null,Object? status = null,Object? result = freezed,}) {
  return _then(LabOrder(
id: null == id ? _self.id : id // ignore: cast_nullable_to_non_nullable
as int,testName: null == testName ? _self.testName : testName // ignore: cast_nullable_to_non_nullable
as String,orderedOn: null == orderedOn ? _self.orderedOn : orderedOn // ignore: cast_nullable_to_non_nullable
as DateTime,doctor: null == doctor ? _self.doctor : doctor // ignore: cast_nullable_to_non_nullable
as Doctor,status: null == status ? _self.status : status // ignore: cast_nullable_to_non_nullable
as LabOrderStatus,result: freezed == result ? _self.result : result // ignore: cast_nullable_to_non_nullable
as LabResult?,
  ));
}
/// Create a copy of LabOrder
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$DoctorCopyWith<$Res> get doctor {
  
  return $DoctorCopyWith<$Res>(_self.doctor, (value) {
    return _then(_self.copyWith(doctor: value));
  });
}/// Create a copy of LabOrder
/// with the given fields replaced by the non-null parameter values.
@override
@pragma('vm:prefer-inline')
$LabResultCopyWith<$Res>? get result {
    if (_self.result == null) {
    return null;
  }

  return $LabResultCopyWith<$Res>(_self.result!, (value) {
    return _then(_self.copyWith(result: value));
  });
}
}


/// Adds pattern-matching-related methods to [LabOrder].
extension LabOrderPatterns on LabOrder {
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
