import 'dart:async';

import 'package:dio/dio.dart';
import 'package:hms_mobile/app/mock_api.dart';
import 'package:hms_mobile/core/config/app_config.dart';
import 'package:hms_mobile/core/networking/api_dio.dart';
import 'package:hms_mobile/core/networking/mock/mock_backend_adapter.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/core/storage/token_store.dart';

class AppDependencies {
  const new({required this.session, required this.dio});

  final Session session;
  final Dio dio;

  static Future<AppDependencies> load({HttpClientAdapter? adapter}) async {
    final tokens = TokenStore();
    final session = Session(tokens);
    await session.restore();
    final dio = createApiDio(
      baseUrl: AppConfig.apiBaseUrl,
      tokenStore: tokens,
      adapter: adapter ?? _mockAdapterIfEnabled(),
      onUnauthorized: () => unawaited(session.logOut()),
    );
    return AppDependencies(session: session, dio: dio);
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
