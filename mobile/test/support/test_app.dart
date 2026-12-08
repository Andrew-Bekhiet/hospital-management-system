import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/app/app_dependencies.dart';
import 'package:hms_mobile/app/hms_app.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/core/storage/token_store.dart';
import 'package:material_ui/material_ui.dart';

const seededPatientEmail = 'mariam@example.com';
const seededPatientPassword = 'password123';

/// Pumps the real app against the mock backend holding [store].
/// [storedToken] starts the app logged in; [adapter] replaces the mock
/// backend, e.g. to wrap it; [documentOpener] stands in for the phone's
/// PDF app.
Future<void> pumpHmsApp(
  WidgetTester tester, {
  required MockStore store,
  String? storedToken,
  HttpClientAdapter? adapter,
  DocumentOpener? documentOpener,
}) async {
  FlutterSecureStorage.setMockInitialValues({});
  if (storedToken != null) await TokenStore().save(storedToken);
  final dependencies = await AppDependencies.load(
    adapter: adapter ?? mockBackendFor(store),
    documentOpener: documentOpener ?? OpenedDocuments(),
  );
  await tester.pumpWidget(HmsApp(dependencies: dependencies));
  await tester.pumpAndSettle();
}

MockBackendAdapter mockBackendFor(MockStore store) =>
    MockBackendAdapter(routes: mockRoutes, store: store);

/// Switches the bottom navigation to the tab labelled [label].
Future<void> openTab(WidgetTester tester, String label) async {
  await tester.tap(
    find.descendant(of: find.byType(NavigationBar), matching: find.text(label)),
  );
  await tester.pumpAndSettle();
}

/// A token the mock backend accepts for the seeded patient.
String issueSeededPatientToken(MockStore store) =>
    store.issueToken(store.accountByEmail(seededPatientEmail)!);

/// Stands in for the phone's PDF app and keeps every document handed to it.
class OpenedDocuments implements DocumentOpener {
  final List<({String fileName, List<int> bytes})> documents = [];

  @override
  Future<void> openPdf(List<int> bytes, {required String fileName}) async {
    documents.add((fileName: fileName, bytes: bytes));
  }
}
