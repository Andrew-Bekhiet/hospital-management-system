import 'package:dio/dio.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_request.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_response.dart';
import 'package:retrofit/retrofit.dart';

part 'chat_api.g.dart';

@RestApi()
abstract class ChatApi {
  factory(Dio dio) = _ChatApi;

  @POST('/lily/chat')
  Future<LilyChatResponse> sendMessage(@Body() LilyChatRequest request);
}
