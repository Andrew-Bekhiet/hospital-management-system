import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/profile/state/profile_controller.dart';
import 'package:hms_mobile/features/profile/state/profile_load.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_form.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class EditProfilePage extends StatelessWidget {
  const new({required this.controller, super.key});

  final ProfileController controller;

  /// The edit route is a sibling of the profile page in the navigator, not a
  /// descendant, so the profile page's controller travels as the route extra.
  static void open(BuildContext context) {
    final controller = context.read<ProfileController>()..discardSaveErrors();
    unawaited(context.push(AppRoutes.editProfile, extra: controller));
  }

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider.value(
      value: controller,
      child: Scaffold(
        appBar: AppBar(title: const Text('Edit profile')),
        body: switch (controller.load) {
          ProfileLoaded(:final profile) => EditProfileForm(initial: profile),
          ProfileLoading() || ProfileLoadFailed() => const Center(
            child: CircularProgressIndicator(),
          ),
        },
      ),
    );
  }
}
