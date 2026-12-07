import 'package:hms_mobile/features/profile/state/profile_controller.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// A profile form field that shows the API's validation messages for
/// [errorKey] under itself.
class ProfileTextField extends StatelessWidget {
  const new({
    required this.controller,
    required this.label,
    required this.errorKey,
    this.keyboardType,
    this.isRequired = false,
    super.key,
  });

  final TextEditingController controller;
  final String label;
  final String errorKey;
  final TextInputType? keyboardType;
  final bool isRequired;

  @override
  Widget build(BuildContext context) {
    final apiErrors = context.select<ProfileController, List<String>?>(
      (profile) => profile.fieldErrors[errorKey],
    );
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      decoration: InputDecoration(
        labelText: label,
        errorText: apiErrors?.join('\n'),
      ),
      validator: isRequired ? _requireText : null,
    );
  }

  String? _requireText(String? value) =>
      (value ?? '').trim().isEmpty ? '$label is required.' : null;
}
