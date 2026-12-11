import 'package:freezed_annotation/freezed_annotation.dart';

part 'queue_ticket.freezed.dart';
part 'queue_ticket.g.dart';

@JsonEnum(fieldRename: FieldRename.snake)
enum QueueTicketStatus { waiting, called }

/// The patient's place in today's queue. The API sends `position` 0 for the
/// patient being called and 1 for the next waiting patient.
@freezed
@JsonSerializable()
class const QueueTicket({
  required final int id,
  required final int queueNumber,
  required final QueueTicketStatus status,
  required final int estimatedWaitMinutes,
  required final String doctorName,
  final int? position,
}) with _$QueueTicket {
  factory fromJson(Map<String, Object?> json) => _$QueueTicketFromJson(json);

  Map<String, Object?> toJson() => _$QueueTicketToJson(this);
}
