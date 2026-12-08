import 'dart:developer';
import 'dart:io';

import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';

/// Hands a downloaded document to the phone, which opens it in the
/// patient's PDF app.
abstract interface class DocumentOpener {
  /// Throws [DocumentOpenException] when the phone cannot open it.
  Future<void> openPdf(List<int> bytes, {required String fileName});
}

class DocumentOpenException implements Exception {
  const new(this.message);

  final String message;

  @override
  String toString() => 'DocumentOpenException: $message';
}

class SystemDocumentOpener implements DocumentOpener {
  static const _openFailedMessage =
      'The document could not be opened. Try again.';

  @override
  Future<void> openPdf(List<int> bytes, {required String fileName}) async {
    final OpenResult result;
    try {
      result = await OpenFilex.open(
        await _saveToCache(bytes, fileName),
        type: 'application/pdf',
      );
    } on Exception catch (error, stackTrace) {
      log('Could not open $fileName', error: error, stackTrace: stackTrace);
      throw const DocumentOpenException(_openFailedMessage);
    }
    if (result.type == ResultType.done) return;
    throw DocumentOpenException(switch (result.type) {
      ResultType.noAppToOpen =>
        'No app on this phone can open PDF files. Install a PDF reader and '
            'try again.',
      _ => _openFailedMessage,
    });
  }

  // The cache directory keeps health records out of the patient's
  // Downloads and lets the system clear them.
  Future<String> _saveToCache(List<int> bytes, String fileName) async {
    final directory = await getTemporaryDirectory();
    final file = File('${directory.path}/$fileName');
    await file.writeAsBytes(bytes, flush: true);
    return file.path;
  }
}
