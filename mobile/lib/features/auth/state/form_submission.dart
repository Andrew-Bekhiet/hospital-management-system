import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';

/// Submitting state and API errors shared by the auth screens.
abstract class FormSubmission extends ChangeNotifier {
  bool _isSubmitting = false;
  bool _isDisposed = false;
  String? _errorMessage;
  Map<String, List<String>> _fieldErrors = const {};

  bool get isSubmitting => _isSubmitting;

  String? get errorMessage => _errorMessage;

  /// The API's first message for [field], a snake_case key.
  String? fieldError(String field) => _fieldErrors[field]?.firstOrNull;

  @protected
  Future<void> submit(Future<void> Function() send) async {
    if (_isSubmitting) return;
    _isSubmitting = true;
    _errorMessage = null;
    _fieldErrors = const {};
    notifyListeners();
    try {
      await send();
    } on ApiException catch (error) {
      _errorMessage = error.message;
      _fieldErrors = error.fieldErrors;
    } finally {
      _isSubmitting = false;
      // A successful sign-in makes the router drop this screen, and with it
      // this notifier, before send() returns.
      if (!_isDisposed) notifyListeners();
    }
  }

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }
}
