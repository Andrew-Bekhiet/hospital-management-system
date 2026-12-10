import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/data/models/doctor.dart';

/// One doctor plus the full department record. The doctor endpoint embeds a
/// trimmed department, so the page fetches the full one for its description.
typedef DoctorDetail = ({Doctor doctor, Department? department});

class DoctorDetailNotifier extends SafeChangeNotifier {
  new(this._repository, this.doctorId);

  final BrowseRepository _repository;
  final int doctorId;

  LoadState<DoctorDetail> _state = const Loading();

  LoadState<DoctorDetail> get state => _state;

  Future<void> load() async {
    _state = const Loading();
    notifyListeners();
    try {
      final doctor = await _repository.fetchDoctor(doctorId);
      final departmentId = doctor.department?.id;
      final department = departmentId == null
          ? null
          : await _repository.fetchDepartment(departmentId);
      _state = Loaded((doctor: doctor, department: department));
    } on ApiException catch (error) {
      _state = LoadFailed(error.message);
    }
    notifyListeners();
  }
}
