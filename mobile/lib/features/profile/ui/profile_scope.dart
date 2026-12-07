import 'dart:async';

import 'package:dio/dio.dart';
import 'package:hms_mobile/features/profile/data/profile_api.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/profile_controller.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides one [ProfileController] to every profile route, so the view and
/// edit pages share the loaded profile.
class ProfileScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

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
      child: child,
    );
  }
}
