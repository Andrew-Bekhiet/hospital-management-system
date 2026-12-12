import 'dart:developer';

import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/safe_change_notifier.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/chat/data/chat_repository.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_message.dart';
import 'package:hms_mobile/features/chat/state/chat_entry.dart';

/// Holds the active conversation with Lily and resolves any suggested
/// department against the hospital directory so the patient can open its
/// doctors directly.
class ChatNotifier extends SafeChangeNotifier {
  new(this._chat, this._browse);

  static const int maxHistoryLength = 12;
  static const int maxMessageLength = 1000;

  static const _welcomeMessage = ChatEntry(
    role: ChatSenderRole.lily,
    text:
        "Hi! I'm Lily, your hospital assistant. Tell me how I can help and I "
        'can suggest the right department or share hospital info. Please note '
        'I do not diagnose or prescribe medication.',
  );

  final ChatRepository _chat;
  final BrowseRepository _browse;

  final List<ChatEntry> _entries = [_welcomeMessage];
  final List<LilyChatMessage> _apiHistory = [];
  List<Department>? _departments;
  bool _isSending = false;

  List<ChatEntry> get entries => List.unmodifiable(_entries);
  bool get isSending => _isSending;

  Future<void> loadDepartments() => _loadDepartmentsQuietly();

  /// Sends [rawText] to `/lily/chat` along with up to 12 prior turns. Throws
  /// [ApiException] if the server rejects or cannot answer the request.
  Future<void> sendMessage(String rawText) async {
    final text = rawText.trim();
    if (text.isEmpty || _isSending) return;

    final userEntry = ChatEntry(role: ChatSenderRole.user, text: text);
    _entries.add(userEntry);
    _isSending = true;
    notifyListeners();

    final history = _boundedHistory();
    try {
      final response = await _chat.sendMessage(message: text, history: history);
      if (response.department != null && _departments == null) {
        await _loadDepartmentsQuietly();
      }
      final matchedDepartment = _matchDepartment(response.department);
      _apiHistory.addAll([
        LilyChatMessage(role: ChatSenderRole.user, text: text),
        LilyChatMessage(
          role: ChatSenderRole.lily,
          text: response.reply,
          clarifying: response.needsClarification ? true : null,
        ),
      ]);
      _entries.add(
        ChatEntry(
          role: ChatSenderRole.lily,
          text: response.reply,
          clarifying: response.needsClarification,
          departmentName: response.department,
          department: matchedDepartment,
          isEmergency: response.isEmergency,
          erPhone: response.erPhone,
          ambulancePhone: response.ambulancePhone,
        ),
      );
    } on ApiException {
      _entries.remove(userEntry);
      rethrow;
    } finally {
      _isSending = false;
      notifyListeners();
    }
  }

  /// Looks up [departmentName] in the directory, fetching departments if they
  /// were not loaded earlier.
  Future<Department?> resolveDepartment(String departmentName) async {
    final cached = _matchDepartment(departmentName);
    if (cached != null) return cached;
    await _loadDepartmentsQuietly(force: true);
    return _matchDepartment(departmentName);
  }

  List<LilyChatMessage> _boundedHistory() {
    if (_apiHistory.length <= maxHistoryLength) {
      return List.of(_apiHistory);
    }
    return _apiHistory.sublist(_apiHistory.length - maxHistoryLength);
  }

  Future<void> _loadDepartmentsQuietly({bool force = false}) async {
    if (!force && _departments != null) return;
    try {
      _departments = await _browse.fetchDepartments();
    } on ApiException catch (error) {
      // Directory lookup failure should not block chatting with Lily.
      log('Could not load departments for Lily chat: $error');
    }
  }

  Department? _matchDepartment(String? departmentName) {
    final departments = _departments;
    final target = departmentName?.trim().toLowerCase();
    if (departments == null || target == null || target.isEmpty) return null;
    for (final department in departments) {
      if (department.name.trim().toLowerCase() == target) {
        return department;
      }
    }
    return null;
  }
}
