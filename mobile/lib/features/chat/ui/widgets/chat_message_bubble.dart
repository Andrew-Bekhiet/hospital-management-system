import 'dart:async';

import 'package:hms_mobile/core/files/phone_launcher.dart';
import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/chat/data/models/lily_chat_message.dart';
import 'package:hms_mobile/features/chat/state/chat_entry.dart';
import 'package:hms_mobile/features/chat/ui/widgets/lily_avatar.dart';
import 'package:material_ui/material_ui.dart';

/// One message in the Lily chat thread: white for the patient on the right,
/// light blue with Lily's avatar on the left, plus department or ER actions.
class ChatMessageBubble extends StatelessWidget {
  const new({required this.entry, required this.onOpenDepartment, super.key});

  final ChatEntry entry;
  final void Function(String departmentName, Department? department)
  onOpenDepartment;

  @override
  Widget build(BuildContext context) {
    return switch (entry.role) {
      ChatSenderRole.user => _UserBubble(text: entry.text),
      ChatSenderRole.lily => _LilyBubble(
        entry: entry,
        onOpenDepartment: onOpenDepartment,
      ),
    };
  }
}

class _UserBubble extends StatelessWidget {
  const new({required this.text});

  final String text;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return LayoutBuilder(
      builder: (context, constraints) => Align(
        alignment: Alignment.centerRight,
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: constraints.maxWidth * 0.78),
          child: DecoratedBox(
            decoration: BoxDecoration(
              color: colorScheme.surface,
              border: Border.all(color: colorScheme.outlineVariant),
              borderRadius: const BorderRadius.only(
                topLeft: Radius.circular(18),
                topRight: Radius.circular(18),
                bottomLeft: Radius.circular(18),
                bottomRight: Radius.circular(4),
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Text(
                text,
                style: textTheme.bodyMedium?.copyWith(
                  color: colorScheme.onSurface,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _LilyBubble extends StatelessWidget {
  const new({required this.entry, required this.onOpenDepartment});

  final ChatEntry entry;
  final void Function(String departmentName, Department? department)
  onOpenDepartment;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final departmentName = entry.departmentName;
    return LayoutBuilder(
      builder: (context, constraints) => Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const LilyAvatar(),
          const SizedBox(width: 8),
          ConstrainedBox(
            constraints: BoxConstraints(maxWidth: constraints.maxWidth * 0.76),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                DecoratedBox(
                  decoration: BoxDecoration(
                    color: colorScheme.secondary,
                    borderRadius: const BorderRadius.only(
                      topLeft: Radius.circular(4),
                      topRight: Radius.circular(18),
                      bottomLeft: Radius.circular(18),
                      bottomRight: Radius.circular(18),
                    ),
                  ),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    child: Text(
                      entry.text,
                      style: textTheme.bodyMedium?.copyWith(
                        color: colorScheme.onSecondary,
                      ),
                    ),
                  ),
                ),
                if (departmentName != null && !entry.isEmergency) ...[
                  const SizedBox(height: 8),
                  _SuggestedDepartmentButton(
                    departmentName: departmentName,
                    onPressed: () =>
                        onOpenDepartment(departmentName, entry.department),
                  ),
                ],
                if (entry.isEmergency) ...[
                  const SizedBox(height: 8),
                  _EmergencyContactCard(
                    erPhone: entry.erPhone,
                    ambulancePhone: entry.ambulancePhone,
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SuggestedDepartmentButton extends StatelessWidget {
  const new({required this.departmentName, required this.onPressed});

  final String departmentName;
  final VoidCallback onPressed;

  @override
  Widget build(BuildContext context) {
    return FilledButton.icon(
      onPressed: onPressed,
      icon: const Icon(Icons.medical_services_outlined, size: 18),
      label: Text('See $departmentName doctors'),
    );
  }
}

class _EmergencyContactCard extends StatelessWidget {
  const new({required this.erPhone, required this.ambulancePhone});

  final String? erPhone;
  final String? ambulancePhone;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final resolvedErPhone = _nonEmptyOrNull(erPhone);
    final resolvedAmbulance = _nonEmptyOrNull(ambulancePhone);
    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      color: colorScheme.errorContainer,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: colorScheme.error),
      ),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Icon(Icons.emergency_outlined, color: colorScheme.error),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    'Emergency contact',
                    style: textTheme.titleSmall?.copyWith(
                      color: colorScheme.onErrorContainer,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              'If you are in danger, tap below to call immediately.',
              style: textTheme.bodySmall?.copyWith(
                color: colorScheme.onErrorContainer,
              ),
            ),
            if (resolvedErPhone != null) ...[
              const SizedBox(height: 10),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: colorScheme.error,
                  foregroundColor: colorScheme.onError,
                  minimumSize: const Size.fromHeight(44),
                ),
                onPressed: () => unawaited(
                  launchPhoneCall(context, label: 'ER', phone: resolvedErPhone),
                ),
                icon: const Icon(Icons.call),
                label: Text('Call ER ($resolvedErPhone)'),
              ),
            ],
            if (resolvedAmbulance != null) ...[
              const SizedBox(height: 8),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: colorScheme.onErrorContainer,
                  side: BorderSide(color: colorScheme.error),
                  minimumSize: const Size.fromHeight(44),
                ),
                onPressed: () => unawaited(
                  launchPhoneCall(
                    context,
                    label: 'Ambulance',
                    phone: resolvedAmbulance,
                  ),
                ),
                icon: const Icon(Icons.local_hospital_outlined),
                label: Text('Call Ambulance ($resolvedAmbulance)'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

String? _nonEmptyOrNull(String? value) {
  final trimmed = value?.trim();
  return trimmed == null || trimmed.isEmpty ? null : trimmed;
}
