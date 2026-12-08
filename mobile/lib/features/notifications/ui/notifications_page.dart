import 'package:hms_mobile/core/ui/loaded_list_view.dart';
import 'package:hms_mobile/features/notifications/data/models/patient_notification.dart';
import 'package:material_ui/material_ui.dart';

class NotificationsPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Notifications')),
      body: LoadedListView<PatientNotification>(
        empty: const EmptyListMessage(
          icon: Icons.notifications_none,
          title: 'No notifications yet',
          message: 'Booking changes and released lab results appear here.',
        ),
        itemBuilder: (_, notification) =>
            _NotificationTile(notification: notification),
      ),
    );
  }
}

class _NotificationTile extends StatelessWidget {
  const new({required this.notification});

  final PatientNotification notification;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final localizations = MaterialLocalizations.of(context);
    final createdAt = notification.createdAt;
    final time = localizations.formatTimeOfDay(
      TimeOfDay.fromDateTime(createdAt),
    );
    return Card.outlined(
      margin: EdgeInsets.zero,
      color: notification.isRead ? null : colorScheme.secondaryContainer,
      child: ListTile(
        isThreeLine: true,
        leading: Icon(switch (notification.type) {
          NotificationType.booking => Icons.event_available_outlined,
          NotificationType.labResult => Icons.biotech_outlined,
        }),
        title: Text(
          notification.title,
          style: notification.isRead
              ? null
              : textTheme.bodyLarge?.copyWith(fontWeight: FontWeight.bold),
        ),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(notification.body),
            Text(
              '${localizations.formatShortDate(createdAt)}, $time',
              style: textTheme.bodySmall,
            ),
          ],
        ),
      ),
    );
  }
}
