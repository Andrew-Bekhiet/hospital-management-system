import 'package:hms_mobile/core/state/document_opening.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// A row that downloads its PDF and opens it in the phone's PDF app.
class DocumentTile extends StatelessWidget {
  const new({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.fileName,
    required this.download,
    super.key,
  });

  final IconData icon;
  final String title;
  final String subtitle;
  final String fileName;
  final Future<List<int>> Function() download;

  @override
  Widget build(BuildContext context) {
    final opening = context.watch<DocumentOpening>();
    final isOpening = opening.openingFileName == fileName;
    return Card.outlined(
      margin: EdgeInsets.zero,
      child: ListTile(
        leading: Icon(icon),
        title: Text(title),
        subtitle: Text(subtitle),
        trailing: isOpening
            ? const SizedBox.square(
                dimension: 24,
                child: CircularProgressIndicator(strokeWidth: 2),
              )
            : const Icon(Icons.open_in_new),
        onTap: () => _open(context, opening),
      ),
    );
  }

  Future<void> _open(BuildContext context, DocumentOpening opening) async {
    final messenger = ScaffoldMessenger.of(context);
    await opening.open(fileName: fileName, download: download);
    final error = opening.errorMessage;
    if (error != null) messenger.showSnackBar(SnackBar(content: Text(error)));
  }
}
