import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment_slot.dart';
import 'package:material_ui/material_ui.dart';

/// The day calendar and free-slot chips shared by the booking and reschedule
/// screens.
class SlotPicker extends StatelessWidget {
  const new({
    required this.selectedDate,
    required this.slots,
    required this.selectedSlot,
    required this.onDateSelected,
    required this.onSlotSelected,
    required this.onRetry,
    this.selectableDayPredicate,
    super.key,
  });

  final DateTime? selectedDate;
  final LoadState<List<AppointmentSlot>> slots;
  final AppointmentSlot? selectedSlot;
  final ValueChanged<DateTime> onDateSelected;
  final ValueChanged<AppointmentSlot> onSlotSelected;
  final VoidCallback onRetry;
  final bool Function(DateTime)? selectableDayPredicate;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final firstDate = DateUtils.dateOnly(DateTime.now());
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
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
              selectableDayPredicate: selectableDayPredicate,
              onDateChanged: onDateSelected,
            ),
          ),
        ),
        const SizedBox(height: 24),
        Text('Available times', style: textTheme.titleMedium),
        const SizedBox(height: 12),
        switch (slots) {
          Loading() => const Center(
            child: Padding(
              padding: EdgeInsets.symmetric(vertical: 16),
              child: CircularProgressIndicator(),
            ),
          ),
          LoadFailed(:final message) => _SlotsFailed(
            message: message,
            onRetry: onRetry,
          ),
          Loaded(:final data) => _SlotChoices(
            slots: data,
            selectedSlot: selectedSlot,
            onSlotSelected: onSlotSelected,
          ),
        },
      ],
    );
  }
}

class _SlotChoices extends StatelessWidget {
  const new({
    required this.slots,
    required this.selectedSlot,
    required this.onSlotSelected,
  });

  final List<AppointmentSlot> slots;
  final AppointmentSlot? selectedSlot;
  final ValueChanged<AppointmentSlot> onSlotSelected;

  @override
  Widget build(BuildContext context) {
    if (slots.isEmpty) {
      return Text(
        'No free slots on this day. Choose another date.',
        style: TextTheme.of(context).bodyMedium,
      );
    }
    return Wrap(
      spacing: 10,
      runSpacing: 10,
      children: [
        for (final slot in slots)
          ChoiceChip(
            label: Text(_slotLabel(context, slot)),
            selected: selectedSlot == slot,
            onSelected: (_) => onSlotSelected(slot),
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
