import 'dart:async';

import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/ui/active_tab.dart';
import 'package:hms_mobile/features/appointments/ui/widgets/queue_card.dart';
import 'package:hms_mobile/features/home/data/home_summary.dart';
import 'package:hms_mobile/features/home/ui/widgets/home_banner.dart';
import 'package:hms_mobile/features/home/ui/widgets/home_greeting.dart';
import 'package:hms_mobile/features/home/ui/widgets/home_header.dart';
import 'package:hms_mobile/features/home/ui/widgets/records_card.dart';
import 'package:hms_mobile/features/home/ui/widgets/upcoming_appointment_card.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class HomePage extends StatefulWidget {
  const new({super.key});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> with RefreshOnTabActivation {
  // Reception calls the next patient every few minutes; 15 s keeps the
  // position current without a request storm from an idle phone.
  static const _queuePollInterval = Duration(seconds: 15);

  late final Timer _queuePoll;

  @override
  int get tabIndex => AppRoutes.homeTab;

  @override
  void initState() {
    super.initState();
    _queuePoll = Timer.periodic(_queuePollInterval, (_) {
      final activeTab = context.getInheritedWidgetOfExactType<ActiveTab>();
      final isLoaded =
          context.read<LoadNotifier<HomeSummary>>().state is Loaded;
      if (activeTab?.index == tabIndex && isLoaded) {
        unawaited(_reloadQuietly());
      }
    });
  }

  @override
  void dispose() {
    _queuePoll.cancel();
    super.dispose();
  }

  /// Re-reads the queue and the next visit: reception may have checked the
  /// patient in, or the visit may have started, while another tab was open.
  @override
  void onTabActivated() => unawaited(_reloadQuietly());

  Future<void> _reloadQuietly() async {
    try {
      await context.read<LoadNotifier<HomeSummary>>().refresh();
    } on ApiException {
      // The screen still shows the last good summary.
    }
  }

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<LoadNotifier<HomeSummary>>();
    final colorScheme = Theme.of(context).colorScheme;
    return Scaffold(
      body: DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [
              if (colorScheme.brightness == Brightness.dark)
                // A subtle primary-tinted navy that blends cleanly into the
                // dark surface without turning muddy grey.
                Color.lerp(colorScheme.surface, colorScheme.primary, 0.14)!
              else
                colorScheme.secondary.withValues(alpha: 0.35),
              colorScheme.surface,
            ],
            stops: const [0, 0.55],
          ),
        ),
        child: SafeArea(
          bottom: false,
          child: switch (notifier.state) {
            Loading() => const Center(child: CircularProgressIndicator()),
            LoadFailed(:final message) => _LoadFailed(
              message: message,
              onRetry: notifier.load,
            ),
            Loaded(:final data) => _HomeContent(
              summary: data,
              onRefresh: () => _refresh(context, notifier),
            ),
          },
        ),
      ),
    );
  }
}

/// Fetches the screen again, keeping it on screen and saying so when the
/// server cannot be reached.
Future<void> _refresh(
  BuildContext context,
  LoadNotifier<HomeSummary> notifier,
) async {
  final messenger = ScaffoldMessenger.of(context);
  try {
    await notifier.refresh();
  } on ApiException catch (error) {
    messenger.showSnackBar(SnackBar(content: Text(error.message)));
  }
}

class _HomeContent extends StatelessWidget {
  const new({required this.summary, required this.onRefresh});

  final HomeSummary summary;
  final RefreshCallback onRefresh;

  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      onRefresh: onRefresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          const HomeHeader(),
          const SizedBox(height: 24),
          HomeGreeting(name: summary.patientName),
          const SizedBox(height: 16),
          const HomeBanner(),
          const SizedBox(height: 16),
          IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Expanded(flex: 5, child: RecordsCard()),
                const SizedBox(width: 12),
                Expanded(
                  flex: 6,
                  child: QueueCard(ticket: summary.queueTicket),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          UpcomingAppointmentCard(appointment: summary.upcomingAppointment),
        ],
      ),
    );
  }
}

class _LoadFailed extends StatelessWidget {
  const new({required this.message, required this.onRetry});

  final String message;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              message,
              textAlign: TextAlign.center,
              style: TextTheme.of(context).bodyLarge,
            ),
            const SizedBox(height: 16),
            FilledButton(onPressed: onRetry, child: const Text('Try again')),
          ],
        ),
      ),
    );
  }
}
