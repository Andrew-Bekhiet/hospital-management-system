import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/new_appointment.dart';
import 'package:hms_mobile/features/appointments/state/slot_picker_notifier.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

/// The booking screen: one doctor, one selected date, its free slots, and the
/// chosen slot. The API decides whether the booking succeeds.
class BookingNotifier extends SlotPickerNotifier {
  new(super.appointments, this._browse, {required super.doctorId});

  final BrowseRepository _browse;

  Doctor? _doctor;
  bool _isDoctorLoading = false;
  String? _doctorError;
  bool _isBooking = false;

  Doctor? get doctor => _doctor;
  bool get isDoctorLoading => _isDoctorLoading;
  String? get doctorError => _doctorError;
  bool get isBooking => _isBooking;

  Future<void> start() async {
    await _loadDoctorIfNeeded();
    final doctor = _doctor;
    if (doctor == null) return;
    await selectDate(_firstWorkingDate(doctor));
  }

  Future<void> retry() async {
    _doctorError = null;
    if (_doctor == null) {
      await start();
      return;
    }
    await selectDate(selectedDate ?? _firstWorkingDate(_doctor!));
  }

  /// Books the chosen slot. A 409 means another patient took it; the caller
  /// shows the API message and reloads the day.
  Future<Appointment> book() async {
    final slot = selectedSlot;
    if (slot == null) {
      throw StateError('No slot selected.');
    }
    _isBooking = true;
    notifyListeners();
    try {
      return await appointments.bookAppointment(
        NewAppointment(doctorId: doctorId, startsAt: slot.startsAt),
      );
    } finally {
      _isBooking = false;
      notifyListeners();
    }
  }

  Future<void> _loadDoctorIfNeeded() async {
    if (_doctor != null) return;
    _isDoctorLoading = true;
    notifyListeners();
    try {
      _doctor = await _browse.fetchDoctor(doctorId);
    } on ApiException catch (error) {
      _doctorError = error.message;
    }
    _isDoctorLoading = false;
    notifyListeners();
  }

  DateTime _firstWorkingDate(Doctor doctor) {
    final today = DateTime.now();
    for (var offset = 0; offset < 14; offset++) {
      final date = DateTime(today.year, today.month, today.day + offset);
      if (doctor.workingDays.contains(date.weekday)) return date;
    }
    return DateTime(today.year, today.month, today.day);
  }
}
