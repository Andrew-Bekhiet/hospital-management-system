import 'package:material_ui/material_ui.dart';

const _dayNames = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

/// The name of a working day, where the API numbers Monday as 1.
String dayNameOf(int dayOfWeek) =>
    dayOfWeek >= 1 && dayOfWeek <= 7 ? _dayNames[dayOfWeek - 1] : '';

/// The days the doctor works, as quiet chips.
class DoctorWorkingDays extends StatelessWidget {
  const new({required this.workingDays, super.key});

  final List<int> workingDays;

  @override
  Widget build(BuildContext context) {
    if (workingDays.isEmpty) {
      return Text(
        'No working days scheduled.',
        style: TextTheme.of(context).bodyMedium,
      );
    }
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        for (final day in workingDays)
          Chip(
            label: Text(dayNameOf(day)),
            visualDensity: VisualDensity.compact,
          ),
      ],
    );
  }
}
