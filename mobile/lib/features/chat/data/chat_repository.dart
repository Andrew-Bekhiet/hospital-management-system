import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/chat/data/chat_api.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_message.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_request.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_response.dart';

class ChatRepository {
  const new(this._api);

  final ChatApi _api;

  Future<LilyChatResponse> sendMessage({
    required String message,
    List<LilyChatMessage> history = const [],
  }) => guardApiCall(
    () => _api.sendMessage(
      LilyChatRequest(
        message: message,
        history: history.isEmpty ? null : history,
      ),
    ),
  );
}
