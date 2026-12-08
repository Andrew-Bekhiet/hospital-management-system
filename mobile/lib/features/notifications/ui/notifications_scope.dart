import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/features/notifications/data/notifications_repository.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class NotificationsScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) => startLoading(
        context.read<NotificationsRepository>().fetchNotifications,
      ),
      child: child,
    );
  }
}
