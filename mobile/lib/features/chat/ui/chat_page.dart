import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/chat/state/chat_notifier.dart';
import 'package:hms_mobile/features/chat/ui/widgets/chat_composer.dart';
import 'package:hms_mobile/features/chat/ui/widgets/chat_message_bubble.dart';
import 'package:hms_mobile/features/chat/ui/widgets/lily_avatar.dart';
import 'package:hms_mobile/features/chat/ui/widgets/typing_indicator_bubble.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Chat screen for Lily, the hospital reception assistant.
class ChatPage extends StatefulWidget {
  const new({super.key});

  @override
  State<ChatPage> createState() => _ChatPageState();
}

class _ChatPageState extends State<ChatPage> {
  final _messageController = TextEditingController();
  final _scrollController = ScrollController();
  int _lastItemCount = 0;

  @override
  void dispose() {
    _messageController.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<ChatNotifier>();
    final textTheme = TextTheme.of(context);
    final entries = notifier.entries;
    final itemCount = entries.length + (notifier.isSending ? 1 : 0);
    if (itemCount != _lastItemCount) {
      _lastItemCount = itemCount;
      _scrollToBottom();
    }

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          children: [
            const LilyAvatar(radius: 18),
            const SizedBox(width: 12),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Lily', style: textTheme.titleMedium),
                Text('Hospital Assistant', style: textTheme.bodySmall),
              ],
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.separated(
              controller: _scrollController,
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
              itemCount: itemCount,
              separatorBuilder: (_, _) => const SizedBox(height: 12),
              itemBuilder: (_, index) {
                if (index >= entries.length) {
                  return const TypingIndicatorBubble();
                }
                return ChatMessageBubble(
                  entry: entries[index],
                  onOpenDepartment: _openDepartmentDoctors,
                );
              },
            ),
          ),
          ChatComposer(
            controller: _messageController,
            isSending: notifier.isSending,
            onSend: () => unawaited(_send()),
          ),
        ],
      ),
    );
  }

  Future<void> _send() async {
    final notifier = context.read<ChatNotifier>();
    final rawText = _messageController.text;
    if (rawText.trim().isEmpty || notifier.isSending) return;

    final messenger = ScaffoldMessenger.of(context);
    _messageController.clear();
    try {
      await notifier.sendMessage(rawText);
    } on ApiException catch (error) {
      if (_messageController.text.isEmpty) {
        _messageController.text = rawText;
      }
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    }
  }

  Future<void> _openDepartmentDoctors(
    String departmentName,
    Department? cachedDepartment,
  ) async {
    final notifier = context.read<ChatNotifier>();
    final router = GoRouter.of(context);
    final department =
        cachedDepartment ?? await notifier.resolveDepartment(departmentName);
    if (!mounted) return;
    if (department != null) {
      router.go(AppRoutes.departmentRoute(department.id));
    } else {
      router.go(AppRoutes.doctors);
    }
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_scrollController.hasClients) return;
      _scrollController.animateTo(
        _scrollController.position.maxScrollExtent,
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeOut,
      );
    });
  }
}
