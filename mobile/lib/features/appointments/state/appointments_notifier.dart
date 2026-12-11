import 'dart:developer';

import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/appointments/data/appointments_overview.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';

/// The appointments screen: the upcoming visits and today's queue ticket.
class AppointmentsNotifier extends SafeChangeNotifier {
  new(this._appointments);

  final AppointmentsRepository _appointments;

  LoadState<AppointmentsOverview> _state = const Loading();
  int? _cancellingId;

  LoadState<AppointmentsOverview> get state => _state;
  int? get cancellingId => _cancellingId;

  Future<void> load() async {
    _setState(const Loading());
    try {
      _setState(Loaded(await _appointments.fetchOverview()));
    } on ApiException catch (error) {
      _setState(LoadFailed(error.message));
    }
  }

  /// Fetches again, for pull to refresh or after a reschedule. A failure
  /// throws [ApiException] and keeps what is on screen.
  Future<void> refresh() async {
    if (_state is! Loaded<AppointmentsOverview>) {
      await load();
      return;
    }
    _setState(Loaded(await _appointments.fetchOverview()));
  }

  /// Cancels one visit. The backend decides whether it is still cancellable;
  /// its refusal reaches the caller as [ApiException].
  Future<void> cancel(int appointmentId) async {
    _cancellingId = appointmentId;
    notifyListeners();
    try {
      await _appointments.cancelAppointment(appointmentId);
      _removeAppointment(appointmentId);
      await _reloadAfterCancel();
    } finally {
      _cancellingId = null;
      notifyListeners();
    }
  }

  void _removeAppointment(int appointmentId) {
    final state = _state;
    if (state is! Loaded<AppointmentsOverview>) return;
    _setState(
      Loaded((
        upcoming: [
          for (final appointment in state.data.upcoming)
            if (appointment.id != appointmentId) appointment,
        ],
        queueTicket: state.data.queueTicket,
      )),
    );
  }

  Future<void> _reloadAfterCancel() async {
    try {
      _setState(Loaded(await _appointments.fetchOverview()));
    } on ApiException catch (error) {
      // The cancellation succeeded; pull to refresh restores the list rather
      // than replacing the screen with an error.
      log('Could not reload appointments after cancelling: $error');
    }
  }

  void _setState(LoadState<AppointmentsOverview> state) {
    _state = state;
    notifyListeners();
  }
}
