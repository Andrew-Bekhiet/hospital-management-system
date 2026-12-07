import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:hms_mobile/features/profile/state/edit_profile_notifier.dart';
import 'package:hms_mobile/features/profile/state/profile_notifier.dart';
import 'package:hms_mobile/features/profile/state/profile_state.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_form.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class EditProfilePage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) => EditProfileNotifier(
        context.read<ProfileRepository>(),
        context.read<ProfileNotifier>(),
      ),
      child: const _EditProfileView(),
    );
  }
}

class _EditProfileView extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<EditProfileNotifier>();
    final profileState = context.watch<ProfileNotifier>().state;
    return PopScope(
      canPop: !notifier.isSubmitting,
      child: Scaffold(
        appBar: AppBar(title: const Text('Edit profile')),
        body: switch (profileState) {
          ProfileLoaded(:final profile) => EditProfileForm(initial: profile),
          ProfileLoading() || ProfileLoadFailed() => const Center(
            child: CircularProgressIndicator(),
          ),
        },
      ),
    );
  }
}
