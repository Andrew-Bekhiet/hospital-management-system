import 'package:hms_mobile/core/ui/form_validators.dart';
import 'package:material_ui/material_ui.dart';

class EmailField extends StatelessWidget {
  const new({required this.controller, this.errorText, super.key});

  final TextEditingController controller;

  /// The API's message for this field, shown when the form itself is valid.
  final String? errorText;

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: controller,
      decoration: InputDecoration(
        labelText: 'Email',
        prefixIcon: const Icon(Icons.mail_outlined),
        errorText: errorText,
      ),
      keyboardType: TextInputType.emailAddress,
      textInputAction: TextInputAction.next,
      autofillHints: const [AutofillHints.email],
      autocorrect: false,
      validator: validateEmail,
    );
  }
}
