import 'package:go_router/go_router.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/ui/load_failed_message.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment_slot.dart';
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
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final selectedDate = notifier.selectedDate;
    final firstDate = DateUtils.dateOnly(DateTime.now());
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
        Text('Choose a date', style: textTheme.titleMedium),
        const SizedBox(height: 8),
        Card(
          elevation: 0,
          margin: EdgeInsets.zero,
          color: colorScheme.surface,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(20),
          ),
          child: SizedBox(
            height: 360,
            child: CalendarDatePicker(
              initialDate: selectedDate ?? firstDate,
              firstDate: firstDate,
              lastDate: firstDate.add(const Duration(days: 60)),
              selectableDayPredicate: (date) =>
                  doctor.workingDays.isEmpty ||
                  doctor.workingDays.contains(date.weekday),
              onDateChanged: notifier.selectDate,
            ),
          ),
        ),
        const SizedBox(height: 24),
        Text('Available times', style: textTheme.titleMedium),
        const SizedBox(height: 12),
        switch (notifier.slots) {
          Loading() => const Center(
            child: Padding(
              padding: EdgeInsets.symmetric(vertical: 16),
              child: CircularProgressIndicator(),
            ),
          ),
          LoadFailed(:final message) => _SlotsFailed(
            message: message,
            onRetry: notifier.retry,
          ),
          Loaded(:final data) =>
            data.isEmpty
                ? Text(
                    'No free slots on this day. Choose another date.',
                    style: textTheme.bodyMedium,
                  )
                : Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: [
                      for (final slot in data)
                        ChoiceChip(
                          label: Text(_slotLabel(context, slot)),
                          selected: notifier.selectedSlot == slot,
                          onSelected: (_) => notifier.selectSlot(slot),
                        ),
                    ],
                  ),
        },
        const SizedBox(height: 20),
        Text(
          'The doctor works on ${_workingDaysLabel(doctor.workingDays)}.',
          style: textTheme.bodySmall,
        ),
      ],
    );
  }
}

class _SlotsFailed extends StatelessWidget {
  const new({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(child: Text(message)),
        TextButton(onPressed: onRetry, child: const Text('Try again')),
      ],
    );
  }
}

String _slotLabel(BuildContext context, AppointmentSlot slot) {
  final local = slot.startsAt.toLocal();
  return MaterialLocalizations.of(context)
      .formatTimeOfDay(TimeOfDay.fromDateTime(local));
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
    final date = notifier.selectedDate;
    if (date != null) await notifier.selectDate(date);
  }
}

String _bookedMessage(BuildContext context, Appointment appointment) {
  final localizations = MaterialLocalizations.of(context);
  final local = appointment.startsAt.toLocal();
  final date = localizations.formatMediumDate(local);
  final time = localizations.formatTimeOfDay(TimeOfDay.fromDateTime(local));
  return 'Appointment booked for $date at $time.';
}
