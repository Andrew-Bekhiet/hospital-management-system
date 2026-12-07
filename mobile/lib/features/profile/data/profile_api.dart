import 'package:dio/dio.dart';
import 'package:hms_mobile/features/profile/data/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/profile_update.dart';
import 'package:retrofit/retrofit.dart';

part 'profile_api.g.dart';

@RestApi()
abstract class ProfileApi {
  factory(Dio dio) = _ProfileApi;

  @GET('/patients/me')
  Future<PatientProfile> fetchProfile();

  @PATCH('/patients/me')
  Future<PatientProfile> updateProfile(@Body() ProfileUpdate update);
}
