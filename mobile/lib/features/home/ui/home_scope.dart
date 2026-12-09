import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/home/data/home_repository.dart';
import 'package:hms_mobile/features/home/data/home_summary.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides the home summary the screen shows and loads it once.
class HomeScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final home = HomeRepository(
      context.read<ProfileRepository>(),
      context.read<AppointmentsRepository>(),
    );
    return ChangeNotifierProvider(
      create: (_) => startLoading<HomeSummary>(home.fetchHome),
      child: child,
    );
  }
}
