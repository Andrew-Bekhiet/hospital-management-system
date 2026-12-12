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
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        _ProfileHeader(name: profile.name, email: profile.email),
        const SizedBox(height: 24),
        _SectionCard(
          title: 'Personal details',
          children: [
            _Detail(
              icon: Icons.phone_outlined,
              label: 'Phone',
              value: profile.phone,
            ),
            _Detail(
              icon: Icons.wc_outlined,
              label: 'Gender',
              value: profile.gender?.label ?? 'Not provided',
            ),
            _Detail(
              icon: Icons.home_outlined,
              label: 'Address',
              value: profile.address ?? 'Not provided',
            ),
          ],
        ),
        const SizedBox(height: 16),
        _SectionCard(
          title: 'Emergency contact',
          children: [
            if (contact == null)
              const _NoEmergencyContact()
            else ...[
              _Detail(
                icon: Icons.person_outlined,
                label: 'Name',
                value: contact.name,
              ),
              _Detail(
                icon: Icons.family_restroom,
                label: 'Relationship',
                value: contact.relationship,
              ),
              _Detail(
                icon: Icons.phone_outlined,
                label: 'Phone',
                value: contact.phone,
              ),
            ],
          ],
        ),
      ],
    );
  }
}

class _ProfileHeader extends StatelessWidget {
  const new({required this.name, required this.email});

  final String name;
  final String email;

  String get _initials => name
      .split(RegExp(r'\s+'))
      .where((word) => word.isNotEmpty)
      .take(2)
      .map((word) => word[0].toUpperCase())
      .join();

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Column(
      spacing: 4,
      children: [
        CircleAvatar(
          radius: 40,
          backgroundColor: colorScheme.primaryContainer,
          foregroundColor: colorScheme.onPrimaryContainer,
          child: Text(_initials, style: textTheme.headlineSmall),
        ),
        const SizedBox(height: 8),
        Text(name, textAlign: TextAlign.center, style: textTheme.headlineSmall),
        Text(
          email,
          textAlign: TextAlign.center,
          style: textTheme.bodyMedium?.copyWith(
            color: colorScheme.onSurfaceVariant,
          ),
        ),
      ],
    );
  }
}

class _SectionCard extends StatelessWidget {
  const new({required this.title, required this.children});

  final String title;
  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Card.outlined(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
              child: Text(
                title,
                style: TextTheme.of(context).titleMedium
                    ?.copyWith(color: Theme.of(context).colorScheme.primary),
              ),
            ),
            ...children,
          ],
        ),
      ),
    );
  }
}

class _NoEmergencyContact extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
      child: Column(
        spacing: 8,
        children: [
          Icon(
            Icons.people_outlined,
            size: 40,
            color: colorScheme.onSurfaceVariant,
          ),
          Text('No emergency contact yet', style: textTheme.bodyLarge),
          Text(
            'Add someone the hospital can call if you need help.',
            textAlign: TextAlign.center,
            style: textTheme.bodyMedium?.copyWith(
              color: colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: 4),
          FilledButton.tonal(
            onPressed: () =>
                unawaited(context.push<void>(AppRoutes.editProfile)),
            child: const Text('Add emergency contact'),
          ),
        ],
      ),
    );
  }
}

class _Detail extends StatelessWidget {
  const new({required this.icon, required this.label, required this.value});

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Icon(icon),
      title: Text(value),
      subtitle: Text(label),
    );
  }
}
