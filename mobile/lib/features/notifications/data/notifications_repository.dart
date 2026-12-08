import 'package:hms_mobile/core/networking/guard_api_call.dart';
import 'package:hms_mobile/features/notifications/data/models/patient_notification.dart';
import 'package:hms_mobile/features/notifications/data/notifications_api.dart';

class NotificationsRepository {
  const new(this._api);

  final NotificationsApi _api;

  Future<List<PatientNotification>> fetchNotifications() =>
      guardApiCall(_api.fetchNotifications);
}
