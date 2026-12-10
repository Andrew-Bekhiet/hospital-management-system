/// The initials the app shows when the API has no portrait for a person.
String initialsOf(String name) {
  final initials = name
      .split(RegExp(r'\s+'))
      .where((word) => word.isNotEmpty && !word.endsWith('.'))
      .take(2)
      .map((word) => word[0].toUpperCase())
      .join();
  return initials.isEmpty ? '?' : initials;
}
