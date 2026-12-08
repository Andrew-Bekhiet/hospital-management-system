import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';

abstract class FormSubmission extends SafeChangeNotifier {
  bool _isSubmitting = false;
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
      notifyListeners();
    }
  }
}
