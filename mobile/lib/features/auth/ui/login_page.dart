import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/ui/submit_section.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:hms_mobile/features/auth/data/models/login_request.dart';
import 'package:hms_mobile/features/auth/state/login_notifier.dart';
import 'package:hms_mobile/features/auth/ui/widgets/auth_scaffold.dart';
import 'package:hms_mobile/features/auth/ui/widgets/email_field.dart';
import 'package:hms_mobile/features/auth/ui/widgets/password_field.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class LoginPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) => LoginNotifier(context.read<AuthRepository>()),
      child: const _LoginForm(),
    );
  }
}

class _LoginForm extends StatefulWidget {
  const new();

  @override
  State<_LoginForm> createState() => _LoginFormState();
}

class _LoginFormState extends State<_LoginForm> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _logIn() async {
    if (!_formKey.currentState!.validate()) return;
    await context.read<LoginNotifier>().logIn(
      LoginRequest(email: _email.text.trim(), password: _password.text),
    );
  }

  @override
  Widget build(BuildContext context) {
    final login = context.watch<LoginNotifier>();
    return Form(
      key: _formKey,
      child: AutofillGroup(
        child: AuthScaffold(
          title: 'Log in',
          subtitle: 'Welcome back. Log in to see your patient profile.',
          children: [
            EmailField(
              controller: _email,
              errorText: login.fieldError('email'),
            ),
            PasswordField(
              controller: _password,
              autofillHint: AutofillHints.password,
              errorText: login.fieldError('password'),
              onSubmitted: _logIn,
            ),
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: TextButton(
                onPressed: () =>
                    unawaited(context.push<void>(AppRoutes.resetPassword)),
                child: const Text('Forgot password?'),
              ),
            ),
            SubmitSection(
              label: 'Log in',
              isSubmitting: login.isSubmitting,
              errorMessage: login.errorMessage,
              onPressed: _logIn,
            ),
            TextButton(
              onPressed: () =>
                  unawaited(context.push<void>(AppRoutes.register)),
              child: const Text('Create account'),
            ),
          ],
        ),
      ),
    );
  }
}
