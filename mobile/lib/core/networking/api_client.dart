import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:hms_mobile/core/networking/api_error_response.dart';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  const new(this.message, this.statusCode, {this.fieldErrors = const {}});

  final String message;
  final int statusCode;
  final Map<String, List<String>> fieldErrors;

  @override
  String toString() => 'ApiException($statusCode): $message';
}

class ApiClient {
  new({
    required this.baseUrl,
    http.Client? httpClient,
    FlutterSecureStorage? storage,
  }) : _http = httpClient ?? http.Client(),
       _storage = storage ?? const FlutterSecureStorage();

  static const _tokenKey = 'access_token';

  final String baseUrl;
  final http.Client _http;
  final FlutterSecureStorage _storage;

  Future<void> saveToken(String token) =>
      _storage.write(key: _tokenKey, value: token);

  Future<void> clearToken() => _storage.delete(key: _tokenKey);

  Future<Object?> get(String path) => _send('GET', path);

  Future<Object?> post(String path, Map<String, Object?> body) =>
      _send('POST', path, body);

  Future<Object?> patch(String path, Map<String, Object?> body) =>
      _send('PATCH', path, body);

  Future<Object?> _send(
    String method,
    String path, [
    Map<String, Object?>? body,
  ]) async {
    final request = http.Request(method, Uri.parse('$baseUrl$path'))
      ..headers['Content-Type'] = 'application/json';
    final token = await _storage.read(key: _tokenKey);
    if (token != null) request.headers['Authorization'] = 'Bearer $token';
    if (body != null) request.body = jsonEncode(body);

    final response = await http.Response.fromStream(await _http.send(request));
    final payload = response.body.isEmpty ? null : jsonDecode(response.body);

    if (response.statusCode >= 400) {
      final error = payload is Map<String, Object?>
          ? ApiErrorResponse.fromJson(payload)
          : const ApiErrorResponse();
      throw ApiException(
        error.message ?? response.reasonPhrase ?? 'Request failed',
        response.statusCode,
        fieldErrors: error.errors,
      );
    }
    return payload;
  }
}
