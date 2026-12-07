import 'dart:async';

import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/profile_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides one [ProfileNotifier] to every profile route, so the view and
/// edit pages share the loaded profile.
class ProfileScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) {
        final profile = ProfileNotifier(context.read<ProfileRepository>());
        unawaited(profile.loadProfile());
        return profile;
      },
      child: child,
    );
  }
}
