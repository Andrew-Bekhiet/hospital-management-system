import 'package:freezed_annotation/freezed_annotation.dart';

part 'queue_ticket.freezed.dart';
part 'queue_ticket.g.dart';

@JsonEnum(fieldRename: FieldRename.snake)
enum QueueTicketStatus { waiting, checkedIn, called }

/// The patient's place in today's queue.
@freezed
@JsonSerializable()
class const QueueTicket({
  required final int queueNumber,
  required final QueueTicketStatus status,
  required final int estimatedWaitMinutes,
}) with _$QueueTicket {
  factory fromJson(Map<String, Object?> json) => _$QueueTicketFromJson(json);

  Map<String, Object?> toJson() => _$QueueTicketToJson(this);
}
