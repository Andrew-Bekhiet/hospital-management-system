import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:material_ui/material_ui.dart';

class HomeBanner extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Card(
      elevation: 3,
      margin: EdgeInsets.zero,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => unawaited(context.push<void>(AppRoutes.chat)),
        child: AspectRatio(
          aspectRatio: 1024 / 488,
          child: Image.asset(
            'assets/images/chat_banner.jpg',
            fit: BoxFit.cover,
            semanticLabel: 'Need help? Chat with our chatbot Lily',
          ),
        ),
      ),
    );
  }
}
