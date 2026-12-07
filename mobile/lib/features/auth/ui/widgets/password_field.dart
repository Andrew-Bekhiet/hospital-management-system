import 'package:hms_mobile/core/ui/form_validators.dart';
import 'package:material_ui/material_ui.dart';

class PasswordField extends StatefulWidget {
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
  State<PasswordField> createState() => _PasswordFieldState();
}

class _PasswordFieldState extends State<PasswordField> {
  bool _isObscured = true;

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: widget.controller,
      decoration: InputDecoration(
        labelText: 'Password',
        prefixIcon: const Icon(Icons.lock_outlined),
        suffixIcon: IconButton(
          tooltip: _isObscured ? 'Show password' : 'Hide password',
          icon: Icon(
            _isObscured
                ? Icons.visibility_outlined
                : Icons.visibility_off_outlined,
          ),
          onPressed: () => setState(() => _isObscured = !_isObscured),
        ),
        errorText: widget.errorText,
      ),
      obscureText: _isObscured,
      keyboardType: TextInputType.visiblePassword,
      textInputAction: TextInputAction.done,
      autofillHints: [widget.autofillHint],
      autocorrect: false,
      enableSuggestions: false,
      validator: requireValue('Enter your password.'),
      onFieldSubmitted: (_) => widget.onSubmitted(),
    );
  }
}
