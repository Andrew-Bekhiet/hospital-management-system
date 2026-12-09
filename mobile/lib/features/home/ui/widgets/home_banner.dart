import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:material_ui/material_ui.dart';

class HomeBanner extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final onBanner = colorScheme.onSecondary;
    final borderRadius = BorderRadius.circular(24);
    return Material(
      color: Colors.transparent,
      borderRadius: borderRadius,
      clipBehavior: Clip.antiAlias,
      child: Ink(
        height: 120,
        decoration: BoxDecoration(
          borderRadius: borderRadius,
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color.lerp(colorScheme.secondary, colorScheme.primary, 0.5)!,
              Color.lerp(colorScheme.tertiary, colorScheme.primary, 0.55)!,
            ],
          ),
        ),
        child: InkWell(
          onTap: () => unawaited(context.push<void>(AppRoutes.chat)),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Better Care.\nA Healthier Tomorrow.',
                        style: textTheme.titleLarge?.copyWith(color: onBanner),
                      ),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.chat_bubble_outline,
                            size: 18,
                            color: onBanner,
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              'Need help? Chat with our chatbot Lily',
                              style: textTheme.bodyMedium?.copyWith(
                                color: onBanner,
                                fontWeight: FontWeight.w500,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Icon(
                  Icons.local_hospital_outlined,
                  size: 52,
                  color: onBanner.withValues(alpha: 0.25),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
