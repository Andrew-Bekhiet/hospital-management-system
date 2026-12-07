abstract final class AppConfig {
  static const apiBaseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8000/api/v1',
  );

  // On until the backend serves the endpoints (HOS-26).
  static const useMockApi = bool.fromEnvironment(
    'MOCK_API',
    defaultValue: true,
  );
}
