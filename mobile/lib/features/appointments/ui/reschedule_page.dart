import 'package:go_router/go_router.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/state/reschedule_notifier.dart';
import 'package:hms_mobile/features/appointments/ui/widgets/slot_picker.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Moves one appointment to another free slot of the same doctor.
class ReschedulePage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<RescheduleNotifier>();
    return Scaffold(
      appBar: AppBar(title: const Text('Reschedule Appointment')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          _CurrentVisit(appointment: notifier.appointment),
          const SizedBox(height: 16),
          SlotPicker(
            selectedDate: notifier.selectedDate,
            slots: notifier.slots,
            selectedSlot: notifier.selectedSlot,
            onDateSelected: notifier.selectDate,
            onSlotSelected: notifier.selectSlot,
            onRetry: notifier.retrySlots,
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.fromLTRB(20, 8, 20, 16),
        child: SizedBox(
          width: double.infinity,
          child: FilledButton(
            onPressed: notifier.selectedSlot == null || notifier.isRescheduling
                ? null
                : () => _reschedule(context, notifier),
            child: notifier.isRescheduling
                ? const SizedBox.square(
                    dimension: 20,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text('Confirm new time'),
          ),
        ),
      ),
    );
  }
}

Future<void> _reschedule(
  BuildContext context,
  RescheduleNotifier notifier,
) async {
  final messenger = ScaffoldMessenger.of(context);
  final router = GoRouter.of(context);
  try {
    final appointment = await notifier.reschedule();
    if (!context.mounted) return;
    final message = _movedMessage(context, appointment);
    messenger.showSnackBar(SnackBar(content: Text(message)));
    router.pop(true);
  } on ApiException catch (error) {
    messenger.showSnackBar(SnackBar(content: Text(error.message)));
    await notifier.retrySlots();
  }
}

String _movedMessage(BuildContext context, Appointment appointment) {
  final localizations = MaterialLocalizations.of(context);
  final local = appointment.startsAt.toLocal();
  final date = localizations.formatMediumDate(local);
  final time = localizations.formatTimeOfDay(TimeOfDay.fromDateTime(local));
  return 'Appointment moved to $date at $time.';
}

class _CurrentVisit extends StatelessWidget {
  const new({required this.appointment});

  final Appointment appointment;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final localizations = MaterialLocalizations.of(context);
    final startsAt = appointment.startsAt.toLocal();
    final date = localizations.formatMediumDate(startsAt);
    final time = localizations.formatTimeOfDay(
      TimeOfDay.fromDateTime(startsAt),
    );
    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      color: colorScheme.surfaceContainerHighest,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      child: ListTile(
        leading: CircleAvatar(
          backgroundColor: colorScheme.secondary,
          child: Icon(Icons.person_outline, color: colorScheme.onSecondary),
        ),
        title: Text(appointment.doctor.name, style: textTheme.titleMedium),
        subtitle: Text('Currently $date at $time'),
      ),
    );
  }
}
