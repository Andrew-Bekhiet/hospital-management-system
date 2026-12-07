import 'package:dio/dio.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/features/auth/data/auth_api.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

extension ReadAuthRepository on BuildContext {
  AuthRepository readAuthRepository() =>
      AuthRepository(AuthApi(read<Dio>()), read<Session>());
}
