import 'dart:async';

import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/chat/data/chat_repository.dart';
import 'package:hms_mobile/features/chat/state/chat_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Provides [ChatNotifier] to the chat page and preloads the hospital
/// department directory so suggested departments can link to their doctors.
class ChatScope extends StatelessWidget {
  const new({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context) {
    final chat = context.read<ChatRepository>();
    final browse = context.read<BrowseRepository>();
    return ChangeNotifierProvider(
      create: (_) {
        final notifier = ChatNotifier(chat, browse);
        unawaited(notifier.loadDepartments());
        return notifier;
      },
      child: child,
    );
  }
}
