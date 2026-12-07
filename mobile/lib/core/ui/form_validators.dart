// Only the shape: whether the address exists is the backend's call.
final _emailShape = RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$');

String? validateEmail(String? value) {
  final email = value?.trim() ?? '';
  if (email.isEmpty) return 'Enter your email.';
  if (!_emailShape.hasMatch(email)) return 'Enter a valid email address.';
  return null;
}

String? Function(String?) requireValue(String message) =>
    (value) => (value?.trim().isEmpty ?? true) ? message : null;
