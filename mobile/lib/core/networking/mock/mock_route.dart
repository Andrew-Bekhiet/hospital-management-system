import 'package:hms_mobile/core/networking/mock/mock_store.dart';

typedef MockHandler = MockResponse Function(
  MockRequest request,
  MockStore store,
);

class MockRoute {
  const new(this.method, this.path, this.handle);

  final String method;

  /// A path such as `/encounters/{id}/record`; a `{name}` segment matches
  /// any one segment and reaches the handler as a path parameter.
  final String path;
  final MockHandler handle;

  /// The path parameters of [requestPath], or null when it does not match.
  Map<String, String>? match(String requestPath) {
    final pattern = path.split('/');
    final actual = requestPath.split('/');
    if (pattern.length != actual.length) return null;
    final parameters = <String, String>{};
    for (final (index, segment) in pattern.indexed) {
      if (segment.startsWith('{') && segment.endsWith('}')) {
        parameters[segment.substring(1, segment.length - 1)] = actual[index];
      } else if (segment != actual[index]) {
        return null;
      }
    }
    return parameters;
  }
}

class MockRequest {
  const new({
    required this.body,
    this.bearerToken,
    this.pathParameters = const {},
  });

  final Map<String, Object?> body;
  final String? bearerToken;
  final Map<String, String> pathParameters;
}

class MockResponse {
  const new(this.statusCode, [this.body]);

  const new unauthorized()
    : this(401, const {'message': 'Please log in again.'});

  new validationError(Map<String, List<String>> errors)
    : this(400, {
        'message': 'Please correct the highlighted fields.',
        'errors': errors,
      });

  final int statusCode;

  /// Sent as JSON, except a `Uint8List`, which is sent as a PDF file: the
  /// only files the patient app downloads are records and lab results.
  final Object? body;
}

bool isBlankField(Object? value) => value is! String || value.trim().isEmpty;

/// Wraps a handler that needs the logged-in patient, answering 401 when the
/// bearer token is unknown.
MockHandler requirePatient(
  MockResponse Function(MockRequest request, MockAccount patient) handle,
) => (request, store) {
  final patient = store.accountByToken(request.bearerToken);
  if (patient == null) return const MockResponse.unauthorized();
  return handle(request, patient);
};

MockResponse notFound(String what) =>
    MockResponse(404, {'message': '$what not found.'});
