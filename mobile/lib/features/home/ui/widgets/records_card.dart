import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:material_ui/material_ui.dart';

class RecordsCard extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Card(
      elevation: 3,
      margin: EdgeInsets.zero,
      color: colorScheme.surface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => unawaited(context.push<void>(AppRoutes.records)),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: colorScheme.secondary,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      Icons.folder_shared_outlined,
                      color: colorScheme.onSecondary,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text('Medical\nRecords', style: textTheme.titleMedium),
                  const SizedBox(height: 4),
                  Text(
                    'View your records and reports',
                    style: textTheme.bodySmall,
                  ),
                ],
              ),
              Align(
                alignment: Alignment.centerRight,
                child: Icon(Icons.chevron_right, color: colorScheme.onSurface),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
