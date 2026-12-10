import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/ui/load_failed_message.dart';
import 'package:hms_mobile/features/browse/state/doctors_notifier.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_banner.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_card.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_filter_sheet.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// The doctors of one department, or every doctor when opened from the
/// browse page. The search field and filter sheet narrow the list on device.
class DoctorsPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<DoctorsNotifier>();
    return Scaffold(
      appBar: AppBar(title: Text(notifier.department?.name ?? 'Doctors')),
      body: switch (notifier.state) {
        Loading() => const Center(child: CircularProgressIndicator()),
        LoadFailed(:final message) => LoadFailedMessage(
          message: message,
          onRetry: notifier.load,
        ),
        Loaded() => _DoctorsContent(notifier: notifier),
      },
    );
  }
}

class _DoctorsContent extends StatelessWidget {
  const new({required this.notifier});

  final DoctorsNotifier notifier;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final department = notifier.department;
    final doctors = notifier.visibleDoctors;
    return RefreshIndicator(
      onRefresh: () => _refresh(context, notifier),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          if (department != null) ...[
            DoctorBanner(department: department),
            const SizedBox(height: 16),
          ],
          Row(
            children: [
              Expanded(
                child: TextField(
                  onChanged: notifier.search,
                  textInputAction: TextInputAction.search,
                  decoration: InputDecoration(
                    hintText: 'Search doctors...',
                    prefixIcon: const Icon(Icons.search),
                    filled: true,
                    fillColor: colorScheme.surface,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(999),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
              ),
              const SizedBox(width: 8),
              Badge(
                isLabelVisible: notifier.hasFilters,
                child: IconButton.filledTonal(
                  onPressed: () => unawaited(_openFilters(context, notifier)),
                  icon: const Icon(Icons.tune),
                  tooltip: 'Filter doctors',
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          if (doctors.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 48),
              child: Text(
                'No doctors match your search or filters.',
                textAlign: TextAlign.center,
                style: textTheme.bodyMedium,
              ),
            )
          else
            for (final doctor in doctors)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: DoctorCard(
                  doctor: doctor,
                  onTap: () => unawaited(
                    context.push<void>(AppRoutes.doctorRoute(doctor.id)),
                  ),
                ),
              ),
        ],
      ),
    );
  }

  Future<void> _openFilters(
    BuildContext context,
    DoctorsNotifier notifier,
  ) async {
    final filters = await showModalBottomSheet<DoctorFilters>(
      context: context,
      showDragHandle: true,
      isScrollControlled: true,
      builder: (_) => DoctorFilterSheet(
        initialGender: notifier.gender,
        initialAvailability: notifier.availability,
      ),
    );
    if (filters != null) notifier.applyFilters(filters);
  }

  Future<void> _refresh(BuildContext context, DoctorsNotifier notifier) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      await notifier.refresh();
    } on ApiException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    }
  }
}
