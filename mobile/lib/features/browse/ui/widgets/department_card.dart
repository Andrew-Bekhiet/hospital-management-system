import 'package:hms_mobile/features/browse/state/departments_notifier.dart';
import 'package:hms_mobile/features/browse/ui/widgets/department_icon.dart';
import 'package:material_ui/material_ui.dart';

/// One card of the department grid: icon, name, and doctor count.
class DepartmentCard extends StatelessWidget {
  const new({required this.summary, required this.onTap, super.key});

  final DepartmentSummary summary;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final department = summary.department;
    final count = summary.doctorCount;
    return Card(
      elevation: 2,
      margin: EdgeInsets.zero,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            spacing: 6,
            children: [
              DecoratedBox(
                decoration: BoxDecoration(
                  color: colorScheme.secondary.withValues(alpha: 0.35),
                  shape: BoxShape.circle,
                ),
                child: Padding(
                  padding: const EdgeInsets.all(10),
                  child: Icon(
                    departmentIcon(department),
                    color: colorScheme.primary,
                  ),
                ),
              ),
              Text(
                department.name,
                textAlign: TextAlign.center,
                style: textTheme.titleSmall,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              Text(
                count == 1 ? '1 doctor' : '$count doctors',
                style: textTheme.bodySmall,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
