import 'package:hms_mobile/core/ui/load_state_list_view.dart';
import 'package:hms_mobile/features/notifications/data/models/patient_notification.dart';
import 'package:material_ui/material_ui.dart';

class NotificationsPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final localizations = MaterialLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Notifications')),
      body: LoadStateListView<List<PatientNotification>, PatientNotification>(
        itemsOf: (notifications) => notifications,
        empty: const EmptyListMessage(
          icon: Icons.notifications_none,
          title: 'No notifications yet',
          message: 'Booking changes and released lab results appear here.',
        ),
        itemBuilder: (_, notification) {
          final createdAt = notification.createdAt.toLocal();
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
                style: notification.isRead ? null : textTheme.titleSmall,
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
        },
      ),
    );
  }
}
