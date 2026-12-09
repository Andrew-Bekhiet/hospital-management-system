import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:material_ui/material_ui.dart';

class HomeHeader extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Image.asset(
          'assets/images/logo.png',
          height: 44,
          fit: BoxFit.contain,
          semanticLabel: 'Balshifa Hospital logo',
        ),
        const SizedBox(width: 8),
        Expanded(
          child: Image.asset(
            'assets/images/name.png',
            height: 38,
            fit: BoxFit.contain,
            alignment: Alignment.centerLeft,
            semanticLabel: 'Balshifa Hospital',
          ),
        ),
        IconButton(
          tooltip: 'Notifications',
          onPressed: () =>
              unawaited(context.push<void>(AppRoutes.notifications)),
          icon: const Icon(Icons.notifications_outlined),
        ),
      ],
    );
  }
}
