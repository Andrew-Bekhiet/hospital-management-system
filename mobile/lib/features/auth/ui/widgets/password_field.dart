import 'package:hms_mobile/features/auth/ui/auth_validators.dart';
import 'package:material_ui/material_ui.dart';

class PasswordField extends StatelessWidget {
  const new({
    required this.controller,
    required this.autofillHint,
    required this.onSubmitted,
    this.errorText,
    super.key,
  });

  final TextEditingController controller;

  /// [AutofillHints.password] to log in, [AutofillHints.newPassword] to
  /// register.
  final String autofillHint;
  final VoidCallback onSubmitted;
  final String? errorText;

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: controller,
      decoration: InputDecoration(labelText: 'Password', errorText: errorText),
      obscureText: true,
      keyboardType: TextInputType.visiblePassword,
      textInputAction: TextInputAction.done,
      autofillHints: [autofillHint],
      autocorrect: false,
      enableSuggestions: false,
      validator: requireValue('Enter your password.'),
      onFieldSubmitted: (_) => onSubmitted(),
    );
  }
}
