import 'package:hms_mobile/features/profile/data/patient_profile.dart';

sealed class ProfileLoad {
  const new();
}

final class ProfileLoading extends ProfileLoad {
  const new();
}

final class ProfileLoaded extends ProfileLoad {
  const new(this.profile);

  final PatientProfile profile;
}

final class ProfileLoadFailed extends ProfileLoad {
  const new(this.message);

  final String message;
}
