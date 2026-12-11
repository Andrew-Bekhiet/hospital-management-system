import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/appointments/data/models/appointment_slot.dart';

/// The day calendar and slot list shared by booking a new appointment and
/// rescheduling an existing one. The backend decides which slots are free.
abstract class SlotPickerNotifier extends SafeChangeNotifier {
  new(this.appointments, {required this.doctorId});

  final AppointmentsRepository appointments;
  final int doctorId;

  LoadState<List<AppointmentSlot>> _slots = const Loading();
  DateTime? _selectedDate;
  AppointmentSlot? _selectedSlot;

  LoadState<List<AppointmentSlot>> get slots => _slots;
  DateTime? get selectedDate => _selectedDate;
  AppointmentSlot? get selectedSlot => _selectedSlot;

  Future<void> selectDate(DateTime date) async {
    _selectedDate = DateTime(date.year, date.month, date.day);
    _selectedSlot = null;
    _slots = const Loading();
    notifyListeners();
    try {
      final result = await appointments.fetchDoctorSlots(
        doctorId: doctorId,
        date: apiDate(_selectedDate!),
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

  /// Fetches the selected day again, after the API answered with an error.
  Future<void> retrySlots() async {
    final date = _selectedDate;
    if (date != null) await selectDate(date);
  }
}

/// The `YYYY-MM-DD` date the slots endpoint expects.
String apiDate(DateTime date) =>
    '${date.year.toString().padLeft(4, '0')}-'
    '${date.month.toString().padLeft(2, '0')}-'
    '${date.day.toString().padLeft(2, '0')}';
