import 'package:go_router/go_router.dart';
import 'package:hms_mobile/core/ui/submit_section.dart';
import 'package:hms_mobile/features/profile/data/models/emergency_contact.dart';
import 'package:hms_mobile/features/profile/data/models/gender.dart';
import 'package:hms_mobile/features/profile/data/models/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/models/profile_update.dart';
import 'package:hms_mobile/features/profile/state/edit_profile_notifier.dart';
import 'package:hms_mobile/features/profile/ui/profile_text_field.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class EditProfileForm extends StatefulWidget {
  const new({required this.initial, super.key});

  final PatientProfile initial;

  @override
  State<EditProfileForm> createState() => _EditProfileFormState();
}

class _EditProfileFormState extends State<EditProfileForm> {
  final _formKey = GlobalKey<FormState>();
  late final _name = TextEditingController(text: widget.initial.name);
  late final _phone = TextEditingController(text: widget.initial.phone);
  late Gender? _gender = widget.initial.gender;
  late final _address = TextEditingController(text: widget.initial.address);
  late final _contactName = TextEditingController(
    text: widget.initial.emergencyContact?.name,
  );
  late final _relationship = TextEditingController(
    text: widget.initial.emergencyContact?.relationship,
  );
  late final _contactPhone = TextEditingController(
    text: widget.initial.emergencyContact?.phone,
  );

  @override
  void dispose() {
    for (final controller in [
      _name,
      _phone,
      _address,
      _contactName,
      _relationship,
      _contactPhone,
    ]) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    final notifier = context.read<EditProfileNotifier>();
    await notifier.save(_buildUpdate());
    if (notifier.hasSaved && mounted) context.pop();
  }

  ProfileUpdate _buildUpdate() => ProfileUpdate(
    name: _name.text.trim(),
    phone: _phone.text.trim(),
    gender: _gender,
    address: _trimmedOrNull(_address.text),
    emergencyContact: _buildEmergencyContact(),
  );

  // Whether a partly filled contact is acceptable is the backend's call, so
  // the form only leaves the contact out when every field is empty.
  EmergencyContact? _buildEmergencyContact() {
    final fields = [_contactName, _relationship, _contactPhone];
    if (fields.every((field) => field.text.trim().isEmpty)) return null;
    return EmergencyContact(
      name: _contactName.text.trim(),
      relationship: _relationship.text.trim(),
      phone: _contactPhone.text.trim(),
    );
  }

  String? _trimmedOrNull(String text) =>
      text.trim().isEmpty ? null : text.trim();

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<EditProfileNotifier>();
    final textTheme = TextTheme.of(context);
    return Form(
      key: _formKey,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 16,
          children: [
            Text('Personal details', style: textTheme.titleMedium),
            ProfileTextField(
              controller: _name,
              label: 'Name',
              icon: Icons.person_outlined,
              errorKey: 'name',
              isRequired: true,
            ),
            TextFormField(
              initialValue: widget.initial.email,
              readOnly: true,
              decoration: const InputDecoration(
                labelText: 'Email',
                prefixIcon: Icon(Icons.mail_outlined),
                helperText: 'Your email cannot be changed here.',
              ),
            ),
            ProfileTextField(
              controller: _phone,
              label: 'Phone',
              icon: Icons.phone_outlined,
              errorKey: 'phone',
              keyboardType: TextInputType.phone,
              isRequired: true,
            ),
            DropdownButtonFormField<Gender>(
              initialValue: _gender,
              style: textTheme.bodyLarge,
              decoration: const InputDecoration(
                labelText: 'Gender',
                prefixIcon: Icon(Icons.wc_outlined),
              ),
              items: [
                for (final gender in Gender.values)
                  DropdownMenuItem(value: gender, child: Text(gender.label)),
              ],
              onChanged: (gender) => _gender = gender,
            ),
            ProfileTextField(
              controller: _address,
              label: 'Address',
              icon: Icons.home_outlined,
              errorKey: 'address',
            ),
            const SizedBox(height: 8),
            Text('Emergency contact', style: textTheme.titleMedium),
            ProfileTextField(
              controller: _contactName,
              label: 'Emergency contact name',
              icon: Icons.person_outlined,
              errorKey: 'emergency_contact.name',
            ),
            ProfileTextField(
              controller: _relationship,
              label: 'Relationship',
              icon: Icons.family_restroom,
              errorKey: 'emergency_contact.relationship',
            ),
            ProfileTextField(
              controller: _contactPhone,
              label: 'Emergency contact phone',
              icon: Icons.phone_outlined,
              errorKey: 'emergency_contact.phone',
              keyboardType: TextInputType.phone,
            ),
            const SizedBox(height: 8),
            SubmitSection(
              label: 'Save',
              isSubmitting: notifier.isSubmitting,
              errorMessage: notifier.errorMessage,
              onPressed: _save,
            ),
          ],
        ),
      ),
    );
  }
}
