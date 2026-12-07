import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';
import 'package:material_ui/material_ui.dart';

class ProfileDetails extends StatelessWidget {
  const new({required this.profile, super.key});

  final PatientProfile profile;

  @override
  Widget build(BuildContext context) {
    final contact = profile.emergencyContact;
    final textTheme = TextTheme.of(context);
    return ListView(
      padding: const EdgeInsets.symmetric(vertical: 8),
      children: [
        const _SectionTitle('Contact details'),
        _Detail(label: 'Name', value: profile.name),
        _Detail(label: 'Email', value: profile.email),
        _Detail(label: 'Phone', value: profile.phone),
        _Detail(label: 'Address', value: profile.address ?? 'Not provided'),
        const _SectionTitle('Emergency contact'),
        if (contact == null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('No emergency contact yet', style: textTheme.bodyLarge),
                const SizedBox(height: 4),
                Text(
                  'Add someone the hospital can call if you need help.',
                  style: textTheme.bodyMedium,
                ),
                const SizedBox(height: 12),
                FilledButton.tonal(
                  onPressed: () =>
                      unawaited(context.push<void>(AppRoutes.editProfile)),
                  child: const Text('Add emergency contact'),
                ),
              ],
            ),
          )
        else ...[
          _Detail(label: 'Name', value: contact.name),
          _Detail(label: 'Relationship', value: contact.relationship),
          _Detail(label: 'Phone', value: contact.phone),
        ],
      ],
    );
  }
}

class _SectionTitle extends StatelessWidget {
  const new(this.title);

  final String title;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
      child: Text(
        title,
        style: TextTheme.of(context).titleMedium
            ?.copyWith(color: Theme.of(context).colorScheme.primary),
      ),
    );
  }
}

class _Detail extends StatelessWidget {
  const new({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return ListTile(title: Text(label), subtitle: Text(value));
  }
}
