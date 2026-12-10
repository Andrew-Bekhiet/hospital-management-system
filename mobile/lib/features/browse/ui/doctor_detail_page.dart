import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/ui/load_failed_message.dart';
import 'package:hms_mobile/features/browse/state/doctor_detail_notifier.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_about.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_availability.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_concerns.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_portrait_header.dart';
import 'package:hms_mobile/features/browse/ui/widgets/doctor_working_days.dart';
import 'package:hms_mobile/features/browse/ui/widgets/glow_pill.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// One doctor: a portrait header that collapses into the app bar, the
/// specialty's areas of concern, an About section, and the booking button.
class DoctorDetailPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<DoctorDetailNotifier>();
    return switch (notifier.state) {
      Loading() => Scaffold(
        appBar: AppBar(),
        body: const Center(child: CircularProgressIndicator()),
      ),
      LoadFailed(:final message) => Scaffold(
        appBar: AppBar(),
        body: LoadFailedMessage(message: message, onRetry: notifier.load),
      ),
      Loaded(:final data) => _DoctorDetailView(detail: data),
    };
  }
}

class _DoctorDetailView extends StatelessWidget {
  const new({required this.detail});

  final DoctorDetail detail;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final doctor = detail.doctor;
    final concerns = concernsForSpecialty(doctor.specialty);
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            expandedHeight: 320,
            backgroundColor: colorScheme.surface,
            surfaceTintColor: Colors.transparent,
            foregroundColor: colorScheme.onSurface,
            flexibleSpace: LayoutBuilder(
              builder: (context, constraints) {
                final isCollapsed =
                    constraints.maxHeight <=
                    kToolbarHeight + MediaQuery.paddingOf(context).top + 8;
                return FlexibleSpaceBar(
                  title: isCollapsed ? Text(doctor.name) : null,
                  titlePadding: const EdgeInsetsDirectional.only(
                    start: 56,
                    end: 16,
                    bottom: 16,
                  ),
                  background: DoctorPortraitHeader(doctor: doctor),
                );
              },
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            sliver: SliverList.list(
              children: [
                DoctorAvailabilityChip(doctor: doctor, isGlowing: true),
                if (concerns.isNotEmpty) ...[
                  const SizedBox(height: 24),
                  Text(
                    'Areas of concern',
                    style: TextTheme.of(context).titleMedium,
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: [
                      for (final concern in concerns)
                        GlowPill(
                          label: concern,
                          icon: concernIcon(concern),
                          color: colorScheme.secondary,
                          onColor: colorScheme.onSecondary,
                        ),
                    ],
                  ),
                ],
                const SizedBox(height: 24),
                Text('About', style: TextTheme.of(context).titleMedium),
                const SizedBox(height: 8),
                Text(
                  aboutDoctor(doctor, detail.department),
                  style: TextTheme.of(context).bodyMedium,
                ),
                const SizedBox(height: 24),
                Text('Working days', style: TextTheme.of(context).titleMedium),
                const SizedBox(height: 10),
                DoctorWorkingDays(workingDays: doctor.workingDays),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        minimum: const EdgeInsets.fromLTRB(20, 8, 20, 16),
        child: SizedBox(
          width: double.infinity,
          child: FilledButton.icon(
            onPressed: () => unawaited(
              context.push<void>(AppRoutes.bookAppointmentRoute(doctor.id)),
            ),
            icon: const Icon(Icons.calendar_month_outlined),
            label: const Text('Book Appointment'),
          ),
        ),
      ),
    );
  }
}
