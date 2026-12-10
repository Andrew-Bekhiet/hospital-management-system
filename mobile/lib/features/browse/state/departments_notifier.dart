import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';

/// A department plus the number of doctors the directory lists in it.
typedef DepartmentSummary = ({Department department, int doctorCount});

/// Loads the department directory and the doctor count per department.
class DepartmentsNotifier extends SafeChangeNotifier {
  new(this._repository);

  final BrowseRepository _repository;

  LoadState<List<DepartmentSummary>> _state = const Loading();
  List<DepartmentSummary> _departments = const [];
  String _query = '';

  LoadState<List<DepartmentSummary>> get state => _state;
  String get query => _query;

  List<DepartmentSummary> get visibleDepartments {
    final query = _query.trim().toLowerCase();
    if (query.isEmpty) return _departments;
    return [
      for (final summary in _departments)
        if (summary.department.name.toLowerCase().contains(query)) summary,
    ];
  }

  Future<void> load() => _fetch(showLoading: true);

  Future<void> refresh() => _fetch(showLoading: false);

  void search(String value) {
    _query = value;
    notifyListeners();
  }

  Future<void> _fetch({required bool showLoading}) async {
    if (showLoading) {
      _state = const Loading();
      notifyListeners();
    }
    try {
      final departments = await _repository.fetchDepartments();
      final doctors = await _repository.fetchDoctors();
      // Only departments with a doctor can be browsed and booked, so the
      // administrative and laboratory directories stay off this screen.
      final doctorCounts = <int, int>{};
      for (final doctor in doctors) {
        final departmentId = doctor.department?.id;
        if (departmentId == null) continue;
        doctorCounts[departmentId] = (doctorCounts[departmentId] ?? 0) + 1;
      }
      _departments = [
        for (final department in departments)
          if ((doctorCounts[department.id] ?? 0) > 0)
            (department: department, doctorCount: doctorCounts[department.id]!),
      ];
      _state = Loaded(_departments);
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
