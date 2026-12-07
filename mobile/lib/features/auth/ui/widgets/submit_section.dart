import 'package:material_ui/material_ui.dart';

/// The API's error message above a submit button that shows progress and
/// ignores taps while the request is in flight.
class SubmitSection extends StatelessWidget {
  const new({
    required this.label,
    required this.isSubmitting,
    required this.onPressed,
    this.errorMessage,
    super.key,
  });

  final String label;
  final bool isSubmitting;
  final VoidCallback onPressed;
  final String? errorMessage;

  @override
  Widget build(BuildContext context) {
    final message = errorMessage;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: 12,
      children: [
        if (message != null)
          Text(
            message,
            textAlign: TextAlign.center,
            style: TextTheme.of(context).bodyMedium
                ?.copyWith(color: Theme.of(context).colorScheme.error),
          ),
        FilledButton(
          onPressed: isSubmitting ? null : onPressed,
          child: isSubmitting
              ? const SizedBox.square(
                  dimension: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(label),
        ),
      ],
    );
  }
}
