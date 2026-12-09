import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/more/ui/widgets/day_night_switch.dart';
import 'package:material_ui/material_ui.dart';

/// The fourth tab: the parts of the app that are not main destinations.
class MorePage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final dark = Theme.of(context).brightness == Brightness.dark;
    return Scaffold(
      appBar: AppBar(title: const Text('More')),
      body: ListView(
        children: [
          const _MoreTile(
            icon: Icons.folder_shared_outlined,
            label: 'Health records',
            route: AppRoutes.records,
          ),
          const _MoreTile(
            icon: Icons.notifications_outlined,
            label: 'Notifications',
            route: AppRoutes.notifications,
          ),
          const _MoreTile(
            icon: Icons.person_outlined,
            label: 'Profile',
            route: AppRoutes.profile,
          ),
          ListTile(
            leading: Icon(
              dark ? Icons.dark_mode_outlined : Icons.light_mode_outlined,
            ),
            title: const Text('Day/night mode'),
            trailing: DayNightSwitch(dark: dark),
          ),
          const _MoreTile(
            icon: Icons.help_outline,
            label: 'Help and contact',
            route: AppRoutes.help,
          ),
        ],
      ),
    );
  }
}

class _MoreTile extends StatelessWidget {
  const new({required this.icon, required this.label, required this.route});

  final IconData icon;
  final String label;
  final String route;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon),
      title: Text(label),
      trailing: const Icon(Icons.chevron_right),
      onTap: () => unawaited(context.push<void>(route)),
    );
  }
}
