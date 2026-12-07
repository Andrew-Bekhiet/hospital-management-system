import 'dart:async';

import 'package:dio/dio.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/profile/data/profile_api.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/profile_controller.dart';
import 'package:hms_mobile/features/profile/state/profile_load.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:hms_mobile/features/profile/ui/profile_details.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class ProfilePage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) {
        final controller = ProfileController(
          ProfileRepository(ProfileApi(context.read<Dio>())),
        );
        unawaited(controller.loadProfile());
        return controller;
      },
      child: const _ProfileView(),
    );
  }
}

class _ProfileView extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<ProfileController>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('My profile'),
        actions: [
          if (controller.load is ProfileLoaded)
            IconButton(
              tooltip: 'Edit',
              icon: const Icon(Icons.edit_outlined),
              onPressed: () => EditProfilePage.open(context),
            ),
          IconButton(
            tooltip: 'Log out',
            icon: const Icon(Icons.logout),
            onPressed: () => context.read<Session>().signOut(),
          ),
        ],
      ),
      body: switch (controller.load) {
        ProfileLoading() => const Center(child: CircularProgressIndicator()),
        ProfileLoadFailed(:final message) => _ProfileLoadError(
          message: message,
          onRetry: controller.loadProfile,
        ),
        ProfileLoaded(:final profile) => ProfileDetails(profile: profile),
      },
    );
  }
}

class _ProfileLoadError extends StatelessWidget {
  const new({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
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
            FilledButton(onPressed: onRetry, child: const Text('Try again')),
          ],
        ),
      ),
    );
  }
}
