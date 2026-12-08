import 'package:dio/dio.dart';
import 'package:hms_mobile/features/notifications/data/models/patient_notification.dart';
import 'package:retrofit/retrofit.dart';

part 'notifications_api.g.dart';

@RestApi()
abstract class NotificationsApi {
  factory(Dio dio) = _NotificationsApi;

  @GET('/notifications')
  Future<List<PatientNotification>> fetchNotifications();
}
