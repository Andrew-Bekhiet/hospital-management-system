import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

/// One entry of the browse page: an illustration beside the name of the list
/// it opens.
class BrowseCategoryCard extends StatelessWidget {
  const new({
    required this.title,
    required this.imageAsset,
    required this.imageSemanticLabel,
    required this.route,
    super.key,
  });

  final String title;
  final String imageAsset;
  final String imageSemanticLabel;
  final String route;

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    return Card(
      elevation: 3,
      margin: EdgeInsets.zero,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: () => unawaited(context.push<void>(route)),
        child: Row(
          children: [
            SizedBox(
              width: 132,
              height: 99,
              child: Image.asset(
                imageAsset,
                fit: BoxFit.cover,
                semanticLabel: imageSemanticLabel,
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Text(
                  title,
                  style: textTheme.titleMedium,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
