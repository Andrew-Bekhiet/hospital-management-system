import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment_slot.dart';
import 'package:hms_mobile/features/appointments/data/models/new_appointment.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

/// The booking screen: one doctor, one selected date, its free slots, and the
/// chosen slot. The API decides whether the booking succeeds.
class BookingNotifier extends SafeChangeNotifier {
  new(this._appointments, this._browse, {required this.doctorId});

  final AppointmentsRepository _appointments;
  final BrowseRepository _browse;
  final int doctorId;

  Doctor? _doctor;
  bool _isDoctorLoading = false;
  String? _doctorError;
  LoadState<List<AppointmentSlot>> _slots = const Loading();
  DateTime? _selectedDate;
  AppointmentSlot? _selectedSlot;
  bool _isBooking = false;

  Doctor? get doctor => _doctor;
  bool get isDoctorLoading => _isDoctorLoading;
  String? get doctorError => _doctorError;
  LoadState<List<AppointmentSlot>> get slots => _slots;
  DateTime? get selectedDate => _selectedDate;
  AppointmentSlot? get selectedSlot => _selectedSlot;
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
    await selectDate(_selectedDate ?? _firstWorkingDate(_doctor!));
  }

  Future<void> selectDate(DateTime date) async {
    _selectedDate = DateTime(date.year, date.month, date.day);
    _selectedSlot = null;
    _slots = const Loading();
    notifyListeners();
    try {
      final result = await _appointments.fetchDoctorSlots(
        doctorId: doctorId,
        date: _apiDate(_selectedDate!),
      );
      _slots = Loaded(result.slots);
    } on ApiException catch (error) {
      _slots = LoadFailed(error.message);
    }
    notifyListeners();
  }

  void selectSlot(AppointmentSlot slot) {
    _selectedSlot = slot;
    notifyListeners();
  }

  /// Books the chosen slot. A 409 means another patient took it; the caller
  /// shows the API message and reloads the day.
  Future<Appointment> book() async {
    final slot = _selectedSlot;
    if (slot == null) {
      throw StateError('No slot selected.');
    }
    _isBooking = true;
    notifyListeners();
    try {
      return await _appointments.bookAppointment(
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

  String _apiDate(DateTime date) =>
      '${date.year.toString().padLeft(4, '0')}-'
      '${date.month.toString().padLeft(2, '0')}-'
      '${date.day.toString().padLeft(2, '0')}';
}
