import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:material_ui/material_ui.dart';

/// Opens the reschedule page for [appointment] and, once the visit has
/// moved, calls [refresh] so the calling screen shows its new time.
Future<void> openReschedule(
  BuildContext context,
  Appointment appointment, {
  required Future<void> Function() refresh,
}) async {
  final router = GoRouter.of(context);
  final messenger = ScaffoldMessenger.of(context);
  final moved = await router.push<bool>(
    AppRoutes.rescheduleRoute(appointment.id),
    extra: appointment,
  );
  if (moved != true) return;
  try {
    await refresh();
  } on ApiException catch (error) {
    messenger.showSnackBar(SnackBar(content: Text(error.message)));
  }
}
