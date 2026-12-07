import 'package:hms_mobile/features/profile/data/emergency_contact.dart';
import 'package:hms_mobile/features/profile/data/patient_profile.dart';
import 'package:hms_mobile/features/profile/ui/edit_profile_page.dart';
import 'package:material_ui/material_ui.dart';

class ProfileDetails extends StatelessWidget {
  const new({required this.profile, super.key});

  final PatientProfile profile;

  @override
  Widget build(BuildContext context) {
    final contact = profile.emergencyContact;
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
          const _NoEmergencyContact()
        else
          _EmergencyContactDetails(contact: contact),
      ],
    );
  }
}

class _EmergencyContactDetails extends StatelessWidget {
  const new({required this.contact});

  final EmergencyContact contact;

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        _Detail(label: 'Name', value: contact.name),
        _Detail(label: 'Relationship', value: contact.relationship),
        _Detail(label: 'Phone', value: contact.phone),
      ],
    );
  }
}

class _NoEmergencyContact extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    return Padding(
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
            onPressed: () => EditProfilePage.open(context),
            child: const Text('Add emergency contact'),
          ),
        ],
      ),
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
