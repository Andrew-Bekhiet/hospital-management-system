import 'package:freezed_annotation/freezed_annotation.dart';

part 'reschedule_request.freezed.dart';
part 'reschedule_request.g.dart';

/// The only field a reschedule may change: the new start of the same doctor's
/// appointment. The backend keeps the queue link and validates the slot.
@freezed
@JsonSerializable()
class const RescheduleRequest({required final DateTime startsAt})
    with _$RescheduleRequest {
  factory fromJson(Map<String, Object?> json) =>
      _$RescheduleRequestFromJson(json);

  Map<String, Object?> toJson() => _$RescheduleRequestToJson(this);
}
