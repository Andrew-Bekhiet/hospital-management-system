import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_message.dart';

/// A single message shown in the Lily chat thread.
class ChatEntry {
  const new({
    required this.role,
    required this.text,
    this.clarifying = false,
    this.departmentName,
    this.department,
    this.isEmergency = false,
    this.erPhone,
    this.ambulancePhone,
  });

  final ChatSenderRole role;
  final String text;
  final bool clarifying;
  final String? departmentName;
  final Department? department;
  final bool isEmergency;
  final String? erPhone;
  final String? ambulancePhone;
}
