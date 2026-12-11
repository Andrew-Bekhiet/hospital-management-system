import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/state/slot_picker_notifier.dart';

/// The reschedule screen: the same slot picker as booking, for one existing
/// appointment of the same doctor.
class RescheduleNotifier extends SlotPickerNotifier {
  new(super.appointments, {required this.appointment})
    : super(doctorId: appointment.doctor.id);

  final Appointment appointment;

  bool _isRescheduling = false;

  bool get isRescheduling => _isRescheduling;

  Future<void> start() => selectDate(_initialDate());

  /// Moves the appointment to the chosen slot. The backend rejects a slot
  /// that is no longer free; its message reaches the caller as `ApiException`.
  Future<Appointment> reschedule() async {
    final slot = selectedSlot;
    if (slot == null) {
      throw StateError('No slot selected.');
    }
    _isRescheduling = true;
    notifyListeners();
    try {
      return await appointments.rescheduleAppointment(
        id: appointment.id,
        startsAt: slot.startsAt,
      );
    } finally {
      _isRescheduling = false;
      notifyListeners();
    }
  }

  /// Opens the calendar on the day of the current visit, unless that day has
  /// already passed.
  DateTime _initialDate() {
    final startsAt = appointment.startsAt.toLocal();
    final visitDate = DateTime(startsAt.year, startsAt.month, startsAt.day);
    final today = DateTime.now();
    final firstDate = DateTime(today.year, today.month, today.day);
    return visitDate.isBefore(firstDate) ? firstDate : visitDate;
  }
}
