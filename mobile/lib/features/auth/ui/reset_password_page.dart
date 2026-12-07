import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/auth/state/reset_password_notifier.dart';
import 'package:hms_mobile/features/auth/ui/read_auth_repository.dart';
import 'package:hms_mobile/features/auth/ui/widgets/auth_scaffold.dart';
import 'package:hms_mobile/features/auth/ui/widgets/email_field.dart';
import 'package:hms_mobile/features/auth/ui/widgets/submit_section.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class ResetPasswordPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return ChangeNotifierProvider(
      create: (context) => ResetPasswordNotifier(context.readAuthRepository()),
      child: const _ResetPasswordForm(),
    );
  }
}

class _ResetPasswordForm extends StatefulWidget {
  const new();

  @override
  State<_ResetPasswordForm> createState() => _ResetPasswordFormState();
}

class _ResetPasswordFormState extends State<_ResetPasswordForm> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _requestReset() async {
    if (!_formKey.currentState!.validate()) return;
    await context.read<ResetPasswordNotifier>().requestReset(
      _email.text.trim(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final reset = context.watch<ResetPasswordNotifier>();
    final confirmation = reset.confirmation;
    final textTheme = TextTheme.of(context);
    if (confirmation != null) {
      return AuthScaffold(
        title: 'Reset password',
        children: [
          Text(
            confirmation,
            textAlign: TextAlign.center,
            style: textTheme.bodyLarge,
          ),
          FilledButton(
            onPressed: () => context.go(AppRoutes.login),
            child: const Text('Back to log in'),
          ),
        ],
      );
    }
    return Form(
      key: _formKey,
      child: AuthScaffold(
        title: 'Reset password',
        children: [
          Text(
            'Enter the email you registered with and we will send you a '
            'link to choose a new password.',
            style: textTheme.bodyMedium,
          ),
          EmailField(controller: _email, errorText: reset.fieldError('email')),
          SubmitSection(
            label: 'Send reset link',
            isSubmitting: reset.isSubmitting,
            errorMessage: reset.errorMessage,
            onPressed: _requestReset,
          ),
        ],
      ),
    );
  }
}
