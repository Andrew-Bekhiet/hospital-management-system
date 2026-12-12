import 'package:hms_mobile/core/files/phone_launcher.dart';
import 'package:hms_mobile/features/help/data/hospital_info.dart';
import 'package:material_ui/material_ui.dart';

class HelpPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('Help and contact')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(hospitalName, style: textTheme.titleLarge),
          const SizedBox(height: 4),
          Text(hospitalAddress, style: textTheme.bodyMedium),
          for (final hours in openingHours)
            Text(hours, style: textTheme.bodySmall),
          const SizedBox(height: 16),
          Card.outlined(
            margin: EdgeInsets.zero,
            child: Column(
              children: [
                for (final contact in hospitalContacts)
                  ListTile(
                    leading: const Icon(Icons.phone_outlined),
                    title: Text(contact.label),
                    subtitle: Text(contact.phone),
                    trailing: const Icon(Icons.call),
                    onTap: () => launchPhoneCall(
                      context,
                      label: contact.label,
                      phone: contact.phone,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          Text('Frequently asked questions', style: textTheme.titleMedium),
          const SizedBox(height: 8),
          Card.outlined(
            margin: EdgeInsets.zero,
            clipBehavior: Clip.antiAlias,
            child: Column(
              children: [
                for (final faq in frequentQuestions)
                  ExpansionTile(
                    title: Text(faq.question),
                    expandedAlignment: Alignment.centerLeft,
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                    children: [Text(faq.answer, style: textTheme.bodyMedium)],
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
