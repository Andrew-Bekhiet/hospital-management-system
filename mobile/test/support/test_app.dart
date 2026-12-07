import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/app_dependencies.dart';
import 'package:hms_mobile/app/hms_app.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

const seededPatientEmail = 'mariam@example.com';
const seededPatientPassword = 'password123';

/// Pumps the real app against the mock backend holding [store].
/// [storedToken] starts the app logged in; [adapter] replaces the mock
/// backend, e.g. to wrap it.
Future<void> pumpHmsApp(
  WidgetTester tester, {
  required MockStore store,
  String? storedToken,
  HttpClientAdapter? adapter,
}) async {
  FlutterSecureStorage.setMockInitialValues({});
  if (storedToken != null) await TokenStore().save(storedToken);
  final dependencies = await AppDependencies.load(
    adapter: adapter ?? mockBackendFor(store),
  );
  await tester.pumpWidget(HmsApp(dependencies: dependencies));
  await tester.pumpAndSettle();
}

MockBackendAdapter mockBackendFor(MockStore store) =>
    MockBackendAdapter(routes: mockRoutes, store: store);

/// A token the mock backend accepts for the seeded patient.
String issueSeededPatientToken(MockStore store) =>
    store.issueToken(store.accountByEmail(seededPatientEmail)!);
