import 'package:material_ui/material_ui.dart';

/// Lily's flower avatar shown in the app bar and beside each of her replies.
class LilyAvatar extends StatelessWidget {
  const new({this.radius = 16, super.key});

  final double radius;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    return CircleAvatar(
      radius: radius,
      backgroundColor: colorScheme.secondary,
      backgroundImage: const AssetImage('assets/images/lily_avatar.png'),
    );
  }
}
