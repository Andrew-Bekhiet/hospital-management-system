import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/profile/state/profile_notifier.dart';
import 'package:hms_mobile/features/profile/state/profile_state.dart';
import 'package:hms_mobile/features/profile/ui/profile_details.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class ProfilePage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<ProfileNotifier>();
    return Scaffold(
      appBar: AppBar(
        leading: BackButton(
          onPressed: () {
            if (context.canPop()) context.pop();
          },
        ),
        actions: [
          if (notifier.state is ProfileLoaded)
            IconButton(
              tooltip: 'Edit',
              icon: const Icon(Icons.edit_outlined),
              onPressed: () =>
                  unawaited(context.push<void>(AppRoutes.editProfile)),
            ),
          IconButton(
            tooltip: 'Help and contact',
            icon: const Icon(Icons.help_outline),
            onPressed: () => unawaited(context.push<void>(AppRoutes.help)),
          ),
          IconButton(
            tooltip: 'Log out',
            icon: const Icon(Icons.logout),
            onPressed: () => context.read<Session>().logOut(),
          ),
        ],
      ),
      body: switch (notifier.state) {
        ProfileLoading() => const Center(child: CircularProgressIndicator()),
        ProfileLoadFailed(:final message) => Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  message,
                  textAlign: TextAlign.center,
                  style: TextTheme.of(context).bodyLarge,
                ),
                const SizedBox(height: 16),
                FilledButton(
                  onPressed: notifier.loadProfile,
                  child: const Text('Try again'),
                ),
              ],
            ),
          ),
        ),
        ProfileLoaded(:final profile) => ProfileDetails(profile: profile),
      },
    );
  }
}
