import 'package:hms_mobile/core/networking/mock/mock_store.dart';

typedef MockHandler = MockResponse Function(
  MockRequest request,
  MockStore store,
);

class MockRoute {
  const new(this.method, this.path, this.handle);

  final String method;
  final String path;
  final MockHandler handle;
}

class MockRequest {
  const new({required this.body, this.bearerToken});

  final Map<String, Object?> body;
  final String? bearerToken;
}

class MockResponse {
  const new(this.statusCode, [this.body]);

  const new unauthorized()
    : this(401, const {'message': 'Please log in again.'});

  final int statusCode;
  final Object? body;
}
