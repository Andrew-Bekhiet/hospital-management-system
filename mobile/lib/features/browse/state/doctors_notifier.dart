import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

enum DoctorGenderFilter { male, female }

enum AvailabilityFilter { today, tomorrow }

typedef DoctorsView = ({Department? department, List<Doctor> doctors});

typedef DoctorFilters = ({
  DoctorGenderFilter? gender,
  AvailabilityFilter? availability,
});

/// Loads the doctors of one department (or all doctors), then filters them
/// on the device so the search field answers while the patient types.
class DoctorsNotifier extends SafeChangeNotifier {
  new(this._repository, {this.departmentId});

  final BrowseRepository _repository;
  final int? departmentId;

  LoadState<DoctorsView> _state = const Loading();
  List<Doctor> _doctors = const [];
  Department? _department;
  String _query = '';
  DoctorGenderFilter? _gender;
  AvailabilityFilter? _availability;

  LoadState<DoctorsView> get state => _state;
  Department? get department => _department;
  String get query => _query;
  DoctorGenderFilter? get gender => _gender;
  AvailabilityFilter? get availability => _availability;

  bool get hasFilters => _gender != null || _availability != null;

  List<Doctor> get visibleDoctors {
    final query = _query.trim().toLowerCase();
    final today = DateTime.now().weekday;
    final tomorrow = DateTime.now().add(const Duration(days: 1)).weekday;
    return [
      for (final doctor in _doctors)
        if (_matches(doctor, query: query, today: today, tomorrow: tomorrow))
          doctor,
    ];
  }

  Future<void> load() => _fetch(showLoading: true);

  Future<void> refresh() => _fetch(showLoading: false);

  void search(String value) {
    _query = value;
    notifyListeners();
  }

  void applyFilters(DoctorFilters filters) {
    _gender = filters.gender;
    _availability = filters.availability;
    notifyListeners();
  }

  bool _matches(
    Doctor doctor, {
    required String query,
    required int today,
    required int tomorrow,
  }) {
    if (query.isNotEmpty && !doctor.name.toLowerCase().contains(query)) {
      return false;
    }
    if (_gender != null && doctor.gender != _gender!.name) return false;
    final day = switch (_availability) {
      AvailabilityFilter.today => today,
      AvailabilityFilter.tomorrow => tomorrow,
      null => null,
    };
    if (day != null && !doctor.workingDays.contains(day)) return false;
    return true;
  }

  Future<void> _fetch({required bool showLoading}) async {
    if (showLoading) {
      _state = const Loading();
      notifyListeners();
    }
    try {
      final doctors = await _repository.fetchDoctors(
        departmentId: departmentId,
      );
      final department = departmentId == null
          ? null
          : await _repository.fetchDepartment(departmentId!);
      _department = department;
      _doctors = doctors;
      _state = Loaded((department: department, doctors: doctors));
    } on ApiException catch (error) {
      if (showLoading) {
        _state = LoadFailed(error.message);
      } else {
        rethrow;
      }
    } finally {
      notifyListeners();
    }
  }
}
