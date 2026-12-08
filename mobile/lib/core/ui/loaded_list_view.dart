import 'package:hms_mobile/core/state/load_notifier.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// Shows the list held by the nearest `LoadNotifier<List<T>>`: a spinner
/// while it loads, the API's message with a retry button when it fails, and
/// [empty] when the list has no items. Pull to refresh fetches it again.
class LoadedListView<T> extends StatelessWidget {
  const new({required this.empty, required this.itemBuilder, super.key});

  final EmptyListMessage empty;
  final Widget Function(BuildContext context, T item) itemBuilder;

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<LoadNotifier<List<T>>>();
    return switch (notifier.state) {
      Loading() => const Center(child: CircularProgressIndicator()),
      LoadFailed(:final message) => _LoadFailedMessage(
        message: message,
        onRetry: notifier.load,
      ),
      Loaded(:final data) => RefreshIndicator(
        onRefresh: notifier.refresh,
        child: data.isEmpty
            ? ListView(children: [empty])
            : ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: data.length,
                separatorBuilder: (_, _) => const SizedBox(height: 12),
                itemBuilder: (context, index) =>
                    itemBuilder(context, data[index]),
              ),
      ),
    };
  }
}

class EmptyListMessage extends StatelessWidget {
  const new({
    required this.icon,
    required this.title,
    required this.message,
    super.key,
  });

  final IconData icon;
  final String title;
  final String message;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Padding(
      padding: const EdgeInsets.fromLTRB(32, 96, 32, 32),
      child: Column(
        spacing: 8,
        children: [
          Icon(icon, size: 48, color: colorScheme.onSurfaceVariant),
          Text(
            title,
            textAlign: TextAlign.center,
            style: textTheme.titleMedium,
          ),
          Text(
            message,
            textAlign: TextAlign.center,
            style: textTheme.bodyMedium?.copyWith(
              color: colorScheme.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class _LoadFailedMessage extends StatelessWidget {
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
