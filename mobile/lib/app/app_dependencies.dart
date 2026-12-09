import 'dart:async';

import 'package:dio/dio.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/config/app_config.dart';
import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/networking/api_dio.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/core/storage/token_store.dart';
import 'package:hms_mobile/core/theme/theme_controller.dart';
import 'package:hms_mobile/core/theme/theme_store.dart';

class AppDependencies {
  const new({
    required this.session,
    required this.theme,
    required this.dio,
    required this.documentOpener,
  });

  final Session session;
  final ThemeController theme;
  final Dio dio;
  final DocumentOpener documentOpener;

  static Future<AppDependencies> load({
    HttpClientAdapter? adapter,
    DocumentOpener? documentOpener,
  }) async {
    final tokens = TokenStore();
    final session = Session(tokens);
    await session.restore();
    final theme = ThemeController(const ThemeStore());
    await theme.restore();
    final dio = createApiDio(
      baseUrl: AppConfig.apiBaseUrl,
      tokenStore: tokens,
      adapter: adapter ?? _mockAdapterIfEnabled(),
      onUnauthorized: () => unawaited(session.logOut()),
    );
    return AppDependencies(
      session: session,
      theme: theme,
      dio: dio,
      documentOpener: documentOpener ?? SystemDocumentOpener(),
    );
  }

  static HttpClientAdapter? _mockAdapterIfEnabled() {
    if (!AppConfig.useMockApi) return null;
    return MockBackendAdapter(
      routes: mockRoutes,
      store: seededMockStore(),
      latency: const Duration(milliseconds: 400),
    );
  }
}
