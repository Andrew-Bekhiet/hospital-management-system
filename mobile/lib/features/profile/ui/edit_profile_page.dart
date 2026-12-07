import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/profile/state/profile_controller.dart';
import 'package:hms_mobile/features/profile/state/profile_load.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_form.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class EditProfilePage extends StatelessWidget {
  const new({super.key});

  static void open(BuildContext context) {
    context.read<ProfileController>().discardSaveErrors();
    unawaited(context.push(AppRoutes.editProfile));
  }

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<ProfileController>();
    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile')),
      body: switch (controller.load) {
        ProfileLoaded(:final profile) => EditProfileForm(initial: profile),
        ProfileLoading() ||
        ProfileLoadFailed() => const Center(child: CircularProgressIndicator()),
      },
    );
  }
}
