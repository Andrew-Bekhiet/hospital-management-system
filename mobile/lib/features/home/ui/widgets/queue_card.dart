import 'package:hms_mobile/features/appointments/data/models/queue_ticket.dart';
import 'package:material_ui/material_ui.dart';

class QueueCard extends StatelessWidget {
  const new({required this.ticket, super.key});

  final QueueTicket? ticket;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final ticket = this.ticket;
    return Card(
      elevation: 0,
      margin: EdgeInsets.zero,
      color: colorScheme.secondary,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: ticket == null
            ? const _EmptyQueue()
            : _QueueDetails(ticket: ticket),
      ),
    );
  }
}

class _QueueDetails extends StatelessWidget {
  const new({required this.ticket});

  final QueueTicket ticket;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final onCard = colorScheme.onSecondary;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Image.asset('assets/images/queue_icon.webp', width: 24, height: 24),
            const SizedBox(width: 8),
            Text(
              'Queue',
              style: textTheme.titleMedium?.copyWith(color: onCard),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: Text(
                      '#${ticket.queueNumber.toString().padLeft(3, '0')}',
                      style: textTheme.headlineSmall?.copyWith(
                        color: onCard,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.centerLeft,
                    child: _StatusPill(status: ticket.status),
                  ),
                ],
              ),
            ),
            Container(
              width: 1,
              height: 64,
              margin: const EdgeInsets.symmetric(horizontal: 12),
              color: onCard.withValues(alpha: 0.2),
            ),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Icon(Icons.schedule, color: onCard, size: 20),
                  const SizedBox(height: 4),
                  Text(
                    'Est. Time',
                    style: textTheme.bodySmall?.copyWith(color: onCard),
                  ),
                  Text(
                    '~${ticket.estimatedWaitMinutes} min',
                    style: textTheme.titleMedium?.copyWith(color: onCard),
                  ),
                ],
              ),
            ),
          ],
        ),
      ],
    );
  }
}

class _StatusPill extends StatelessWidget {
  const new({required this.status});

  final QueueTicketStatus status;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: colorScheme.tertiary,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            switch (status) {
              QueueTicketStatus.waiting => Icons.schedule,
              QueueTicketStatus.checkedIn => Icons.check_circle,
              QueueTicketStatus.called => Icons.campaign_outlined,
            },
            size: 16,
            color: colorScheme.onTertiary,
          ),
          const SizedBox(width: 4),
          Text(
            switch (status) {
              QueueTicketStatus.waiting => 'Waiting',
              QueueTicketStatus.checkedIn => 'Checked In',
              QueueTicketStatus.called => 'Called',
            },
            style: textTheme.bodySmall?.copyWith(color: colorScheme.onTertiary),
          ),
        ],
      ),
    );
  }
}

class _EmptyQueue extends StatelessWidget {
  const new();

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final onCard = colorScheme.onSecondary;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Image.asset('assets/images/queue_icon.webp', width: 24, height: 24),
            const SizedBox(width: 8),
            Text(
              'Queue',
              style: textTheme.titleMedium?.copyWith(color: onCard),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(
          "You're not in the queue",
          style: textTheme.titleSmall?.copyWith(color: onCard),
        ),
        const SizedBox(height: 4),
        Text(
          'Check in at reception when you arrive.',
          style: textTheme.bodySmall?.copyWith(color: onCard),
        ),
      ],
    );
  }
}
