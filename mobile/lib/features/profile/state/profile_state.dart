import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';

sealed class ProfileState {
  const new();
}

final class ProfileLoading extends ProfileState {
  const new();
}

final class ProfileLoaded extends ProfileState {
  const new(this.profile);

  final PatientProfile profile;
}

final class ProfileLoadFailed extends ProfileState {
  const new(this.message);

  final String message;
}
