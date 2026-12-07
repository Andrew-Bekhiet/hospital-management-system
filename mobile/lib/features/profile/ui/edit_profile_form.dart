import 'package:go_router/go_router.dart';
import 'package:hms_mobile/features/profile/data/emergency_contact.dart';
import 'package:hms_mobile/features/profile/data/patient_profile.dart';
import 'package:hms_mobile/features/profile/data/profile_update.dart';
import 'package:hms_mobile/features/profile/state/profile_controller.dart';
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
    final isSaved = await context.read<ProfileController>().saveProfile(
      _buildUpdate(),
    );
    if (isSaved && mounted) context.pop();
  }

  ProfileUpdate _buildUpdate() => ProfileUpdate(
    name: _name.text.trim(),
    phone: _phone.text.trim(),
    address: _nullIfBlank(_address.text),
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

  String? _nullIfBlank(String text) => text.trim().isEmpty ? null : text.trim();

  @override
  Widget build(BuildContext context) {
    final controller = context.watch<ProfileController>();
    final textTheme = TextTheme.of(context);
    return Form(
      key: _formKey,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: 16,
          children: [
            Text('Contact details', style: textTheme.titleMedium),
            ProfileTextField(
              controller: _name,
              label: 'Name',
              errorKey: 'name',
              isRequired: true,
            ),
            TextFormField(
              initialValue: widget.initial.email,
              readOnly: true,
              decoration: const InputDecoration(
                labelText: 'Email',
                helperText: 'Your email cannot be changed here.',
              ),
            ),
            ProfileTextField(
              controller: _phone,
              label: 'Phone',
              errorKey: 'phone',
              keyboardType: TextInputType.phone,
              isRequired: true,
            ),
            ProfileTextField(
              controller: _address,
              label: 'Address',
              errorKey: 'address',
            ),
            Text('Emergency contact', style: textTheme.titleMedium),
            ProfileTextField(
              controller: _contactName,
              label: 'Emergency contact name',
              errorKey: 'emergency_contact.name',
            ),
            ProfileTextField(
              controller: _relationship,
              label: 'Relationship',
              errorKey: 'emergency_contact.relationship',
            ),
            ProfileTextField(
              controller: _contactPhone,
              label: 'Emergency contact phone',
              errorKey: 'emergency_contact.phone',
              keyboardType: TextInputType.phone,
            ),
            if (controller.saveError case final message?)
              Text(
                message,
                style: textTheme.bodyMedium?.copyWith(
                  color: Theme.of(context).colorScheme.error,
                ),
              ),
            FilledButton(
              onPressed: controller.isSaving ? null : _save,
              child: controller.isSaving
                  ? const SizedBox.square(
                      dimension: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Save'),
            ),
          ],
        ),
      ),
    );
  }
}
