import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/features/browse/ui/widgets/browse_category_card.dart';
import 'package:material_ui/material_ui.dart';

/// The third tab: the two ways into the hospital's catalogue.
class BrowsePage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 56, 20, 24),
          children: [
            Text('Browse by', style: textTheme.titleLarge),
            const SizedBox(height: 16),
            const BrowseCategoryCard(
              title: 'Departments',
              imageAsset: 'assets/images/browse_departments.png',
              imageSemanticLabel: 'Illustration of the hospital building',
              route: AppRoutes.departments,
            ),
            const SizedBox(height: 12),
            const BrowseCategoryCard(
              title: 'Doctors',
              imageAsset: 'assets/images/browse_doctors.png',
              imageSemanticLabel:
                  'Illustration of a surgeon, a doctor and a nurse',
              route: AppRoutes.doctors,
            ),
          ],
        ),
      ),
    );
  }
}
