import 'package:go_router/go_router.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/ui/load_failed_message.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/ui/widgets/slot_picker.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';
import 'package:hms_mobile/features/browse/state/booking_notifier.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_avatar.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_working_days.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// The booking screen: pick a day the doctor works, then a free slot. The
/// backend decides whether the slot is still free when the button is pressed.
class BookAppointmentPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<BookingNotifier>();
    final doctor = notifier.doctor;
    return Scaffold(
      appBar: AppBar(title: const Text('Book Appointment')),
      body: switch ((notifier.isDoctorLoading, notifier.doctorError, doctor)) {
        (true, _, _) => const Center(child: CircularProgressIndicator()),
        (false, final String message, _) => LoadFailedMessage(
          message: message,
          onRetry: notifier.retry,
        ),
        (false, null, final doctor?) => _BookingContent(
          notifier: notifier,
          doctor: doctor,
        ),
        _ => const SizedBox.shrink(),
      },
      bottomNavigationBar: doctor == null
          ? null
          : SafeArea(
              minimum: const EdgeInsets.fromLTRB(20, 8, 20, 16),
              child: SizedBox(
                width: double.infinity,
                child: FilledButton(
                  onPressed: notifier.selectedSlot == null || notifier.isBooking
                      ? null
                      : () => _book(context, notifier),
                  child: notifier.isBooking
                      ? const SizedBox.square(
                          dimension: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Confirm appointment'),
                ),
              ),
            ),
    );
  }
}

class _BookingContent extends StatelessWidget {
  const new({required this.notifier, required this.doctor});

  final BookingNotifier notifier;
  final Doctor doctor;

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    return ListView(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
      children: [
        Row(
          children: [
            DoctorAvatar(doctor: doctor, radius: 26),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(doctor.name, style: textTheme.titleMedium),
                  Text(doctor.specialty, style: textTheme.bodySmall),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        SlotPicker(
          selectedDate: notifier.selectedDate,
          slots: notifier.slots,
          selectedSlot: notifier.selectedSlot,
          onDateSelected: notifier.selectDate,
          onSlotSelected: notifier.selectSlot,
          onRetry: notifier.retry,
          selectableDayPredicate: doctor.workingDays.isEmpty
              ? null
              : (date) => doctor.workingDays.contains(date.weekday),
        ),
        const SizedBox(height: 20),
        Text(
          'The doctor works on ${_workingDaysLabel(doctor.workingDays)}.',
          style: textTheme.bodySmall,
        ),
      ],
    );
  }
}

String _workingDaysLabel(List<int> workingDays) =>
    workingDays.map(dayNameOf).where((name) => name.isNotEmpty).join(', ');

Future<void> _book(BuildContext context, BookingNotifier notifier) async {
  final messenger = ScaffoldMessenger.of(context);
  final router = GoRouter.of(context);
  try {
    final appointment = await notifier.book();
    if (!context.mounted) return;
    final message = _bookedMessage(context, appointment);
    router.pop();
    messenger.showSnackBar(SnackBar(content: Text(message)));
  } on ApiException catch (error) {
    messenger.showSnackBar(SnackBar(content: Text(error.message)));
    await notifier.retrySlots();
  }
}

String _bookedMessage(BuildContext context, Appointment appointment) {
  final localizations = MaterialLocalizations.of(context);
  final local = appointment.startsAt.toLocal();
  final date = localizations.formatMediumDate(local);
  final time = localizations.formatTimeOfDay(TimeOfDay.fromDateTime(local));
  return 'Appointment booked for $date at $time.';
}
