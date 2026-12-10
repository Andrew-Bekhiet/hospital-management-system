import 'package:hms_mobile/features/browse/data/models/department.dart';
import 'package:hms_mobile/features/browse/ui/widgets/department_icon.dart';
import 'package:material_ui/material_ui.dart';

/// The wide header above a department's doctors.
class DoctorBanner extends StatelessWidget {
  const new({required this.department, super.key});

  final Department department;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final description = department.description;
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            colorScheme.secondary.withValues(alpha: 0.5),
            colorScheme.tertiary.withValues(alpha: 0.35),
          ],
        ),
      ),
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(department.name, style: textTheme.titleLarge),
                const SizedBox(height: 6),
                Text(
                  description == null || description.trim().isEmpty
                      ? 'Specialists in ${department.name.toLowerCase()}.'
                      : description,
                  style: textTheme.bodyMedium,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          const SizedBox(width: 12),
          Icon(
            departmentIcon(department),
            size: 56,
            color: colorScheme.primary.withValues(alpha: 0.8),
          ),
        ],
      ),
    );
  }
}
