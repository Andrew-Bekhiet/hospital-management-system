import 'package:flutter/foundation.dart';
import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';

/// Downloads a document through the API and opens it, one at a time.
class DocumentOpening extends ChangeNotifier {
  new(this._opener);

  final DocumentOpener _opener;

  String? _openingFileName;
  String? _errorMessage;
  bool _isDisposed = false;

  /// The file being downloaded or opened, so its row can show progress.
  String? get openingFileName => _openingFileName;

  /// Why the last [open] failed, or null when it succeeded.
  String? get errorMessage => _errorMessage;

  Future<void> open({
    required String fileName,
    required Future<List<int>> Function() download,
  }) async {
    if (_openingFileName != null) return;
    _openingFileName = fileName;
    _errorMessage = null;
    _notify();
    try {
      await _opener.openPdf(await download(), fileName: fileName);
    } on ApiException catch (error) {
      _errorMessage = error.message;
    } on DocumentOpenException catch (error) {
      _errorMessage = error.message;
    } finally {
      _openingFileName = null;
      _notify();
    }
  }

  void _notify() {
    if (!_isDisposed) notifyListeners();
  }

  @override
  void dispose() {
    _isDisposed = true;
    super.dispose();
  }
}
