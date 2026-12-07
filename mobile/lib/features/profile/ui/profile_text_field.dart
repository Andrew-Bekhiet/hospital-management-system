import 'package:hms_mobile/core/ui/form_validators.dart';
import 'package:hms_mobile/features/profile/state/edit_profile_notifier.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// A profile form field that shows the API's validation messages for
/// [errorKey] under itself.
class ProfileTextField extends StatelessWidget {
  const new({
    required this.controller,
    required this.label,
    required this.icon,
    required this.errorKey,
    this.keyboardType,
    this.isRequired = false,
    super.key,
  });

  final TextEditingController controller;
  final String label;
  final IconData icon;
  final String errorKey;
  final TextInputType? keyboardType;
  final bool isRequired;

  @override
  Widget build(BuildContext context) {
    final apiError = context.select<EditProfileNotifier, String?>(
      (notifier) => notifier.fieldError(errorKey),
    );
    return TextFormField(
      controller: controller,
      keyboardType: keyboardType,
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: Icon(icon),
        errorText: apiError,
      ),
      validator: isRequired ? requireValue('$label is required.') : null,
    );
  }
}
