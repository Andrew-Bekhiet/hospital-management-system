import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';

/// Downloads a document through the API and opens it, one at a time.
class DocumentDownload extends SafeChangeNotifier {
  new(this._opener);

  final DocumentOpener _opener;

  String? _openingFileName;
  String? _errorMessage;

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
    notifyListeners();
    try {
      final bytes = await download();
      // Logging out tears this down; the previous patient's record must not
      // open over the login screen.
      if (isDisposed) return;
      await _opener.openPdf(bytes, fileName: fileName);
    } on ApiException catch (error) {
      _errorMessage = error.message;
    } on DocumentOpenException catch (error) {
      _errorMessage = error.message;
    } finally {
      _openingFileName = null;
      notifyListeners();
    }
  }
}
