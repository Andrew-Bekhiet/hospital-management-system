import 'package:hms_mobile/core/ui/form_validators.dart';
import 'package:hms_mobile/core/ui/submit_section.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:hms_mobile/features/auth/data/models/register_request.dart';
import 'package:hms_mobile/features/auth/state/register_notifier.dart';
import 'package:hms_mobile/features/auth/ui/widgets/auth_scaffold.dart';
import 'package:hms_mobile/features/auth/ui/widgets/email_field.dart';
import 'package:hms_mobile/features/auth/ui/widgets/password_field.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class RegisterPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) => RegisterNotifier(context.read<AuthRepository>()),
      child: const _RegisterForm(),
    );
  }
}

class _RegisterForm extends StatefulWidget {
  const new();

  @override
  State<_RegisterForm> createState() => _RegisterFormState();
}

class _RegisterFormState extends State<_RegisterForm> {
  final _formKey = GlobalKey<FormState>();
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _phone.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _register() async {
    if (!_formKey.currentState!.validate()) return;
    await context.read<RegisterNotifier>().register(
      RegisterRequest(
        name: _name.text.trim(),
        email: _email.text.trim(),
        phone: _phone.text.trim(),
        password: _password.text,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final registration = context.watch<RegisterNotifier>();
    return Form(
      key: _formKey,
      child: AutofillGroup(
        child: AuthScaffold(
          title: 'Create account',
          subtitle: 'Register as a patient to manage your profile.',
          children: [
            TextFormField(
              controller: _name,
              decoration: InputDecoration(
                labelText: 'Full name',
                prefixIcon: const Icon(Icons.person_outlined),
                errorText: registration.fieldError('name'),
              ),
              keyboardType: TextInputType.name,
              textCapitalization: TextCapitalization.words,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.name],
              validator: requireValue('Enter your full name.'),
            ),
            EmailField(
              controller: _email,
              errorText: registration.fieldError('email'),
            ),
            TextFormField(
              controller: _phone,
              decoration: InputDecoration(
                labelText: 'Phone',
                prefixIcon: const Icon(Icons.phone_outlined),
                errorText: registration.fieldError('phone'),
              ),
              keyboardType: TextInputType.phone,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.telephoneNumber],
              validator: requireValue('Enter your phone number.'),
            ),
            PasswordField(
              controller: _password,
              autofillHint: AutofillHints.newPassword,
              errorText: registration.fieldError('password'),
              onSubmitted: _register,
            ),
            SubmitSection(
              label: 'Create account',
              isSubmitting: registration.isSubmitting,
              errorMessage: registration.errorMessage,
              onPressed: _register,
            ),
          ],
        ),
      ),
    );
  }
}
