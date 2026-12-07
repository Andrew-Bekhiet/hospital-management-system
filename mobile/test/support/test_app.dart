import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/app_dependencies.dart';
import 'package:hms_mobile/app/hms_app.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

const seededPatientEmail = 'mariam@example.com';
const seededPatientPassword = 'password123';

/// Pumps the real app against the mock backend. Pass [store] to inspect or
/// pre-arrange backend state; [storedToken] starts the app signed in.
Future<MockStore> pumpHmsApp(
  WidgetTester tester, {
  MockStore? store,
  String? storedToken,
}) async {
  final backend = store ?? seededMockStore();
  FlutterSecureStorage.setMockInitialValues({'access_token': ?storedToken});
  final dependencies = await AppDependencies.load(
    adapter: MockBackendAdapter(routes: mockRoutes, store: backend),
  );
  await tester.pumpWidget(HmsApp(dependencies: dependencies));
  await tester.pumpAndSettle();
  return backend;
}

/// A token the mock backend accepts for the seeded patient.
String signedInTokenFor(MockStore store) =>
    store.issueToken(store.accountByEmail(seededPatientEmail)!);
