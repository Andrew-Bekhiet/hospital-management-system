// GENERATED CODE - DO NOT MODIFY BY HAND
// coverage:ignore-file
// ignore_for_file: type=lint, type=warning, deprecated_member_use, deprecated_member_use_from_same_package
// ignore_for_file: unused_element, deprecated_member_use, deprecated_member_use_from_same_package, use_function_type_syntax_for_parameters, unnecessary_const, avoid_init_to_null, invalid_override_different_default_values_named, prefer_expression_function_bodies, annotate_overrides, invalid_annotation_target, unnecessary_question_mark

part of 'medical_summary.dart';

// **************************************************************************
// FreezedGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// dart format off
T _$identity<T>(T value) => value;

/// @nodoc
mixin _$MedicalSummary {


/// Create a copy of MedicalSummary
/// with the given fields replaced by the non-null parameter values.
@JsonKey(includeFromJson: false, includeToJson: false)
@pragma('vm:prefer-inline')
$MedicalSummaryCopyWith<MedicalSummary> get copyWith => _$MedicalSummaryCopyWithImpl<MedicalSummary>(this as MedicalSummary, _$identity);



@override
bool operator ==(Object other) {
  final _this = this as MedicalSummary;
  return identical(this, other) || (other.runtimeType == runtimeType&&other is MedicalSummary&&const DeepCollectionEquality().equals(other.encounters, _this.encounters)&&const DeepCollectionEquality().equals(other.prescriptions, _this.prescriptions)&&const DeepCollectionEquality().equals(other.labOrders, _this.labOrders));
}

@JsonKey(includeFromJson: false, includeToJson: false)
@override
int get hashCode {
  final _this = this as MedicalSummary;
  return Object.hash(runtimeType,const DeepCollectionEquality().hash(_this.encounters),const DeepCollectionEquality().hash(_this.prescriptions),const DeepCollectionEquality().hash(_this.labOrders));
}

@override
String toString() {
  final _this = this as MedicalSummary;
  return 'MedicalSummary(encounters: ${_this.encounters}, prescriptions: ${_this.prescriptions}, labOrders: ${_this.labOrders})';
}


}

/// @nodoc
abstract mixin class $MedicalSummaryCopyWith<$Res>  {
  factory $MedicalSummaryCopyWith(MedicalSummary value, $Res Function(MedicalSummary) _then) = _$MedicalSummaryCopyWithImpl;
@useResult
$Res call({
 List<Encounter> encounters, List<Prescription> prescriptions, List<LabOrder> labOrders
});




}
/// @nodoc
class _$MedicalSummaryCopyWithImpl<$Res>
    implements $MedicalSummaryCopyWith<$Res> {
  _$MedicalSummaryCopyWithImpl(this._self, this._then);

  final MedicalSummary _self;
  final $Res Function(MedicalSummary) _then;

/// Create a copy of MedicalSummary
/// with the given fields replaced by the non-null parameter values.
@pragma('vm:prefer-inline') @override $Res call({Object? encounters = null,Object? prescriptions = null,Object? labOrders = null,}) {
  return _then(MedicalSummary(
encounters: null == encounters ? _self.encounters : encounters // ignore: cast_nullable_to_non_nullable
as List<Encounter>,prescriptions: null == prescriptions ? _self.prescriptions : prescriptions // ignore: cast_nullable_to_non_nullable
as List<Prescription>,labOrders: null == labOrders ? _self.labOrders : labOrders // ignore: cast_nullable_to_non_nullable
as List<LabOrder>,
  ));
}

}


/// Adds pattern-matching-related methods to [MedicalSummary].
extension MedicalSummaryPatterns on MedicalSummary {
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
