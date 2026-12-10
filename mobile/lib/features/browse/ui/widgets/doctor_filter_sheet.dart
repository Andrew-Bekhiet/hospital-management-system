import 'package:hms_mobile/features/browse/state/doctors_notifier.dart';
import 'package:material_ui/material_ui.dart';

/// The four filter buttons: gender, then availability.
class DoctorFilterSheet extends StatefulWidget {
  const new({this.initialGender, this.initialAvailability, super.key});

  final DoctorGenderFilter? initialGender;
  final AvailabilityFilter? initialAvailability;

  @override
  State<DoctorFilterSheet> createState() => _DoctorFilterSheetState();
}

class _DoctorFilterSheetState extends State<DoctorFilterSheet> {
  DoctorGenderFilter? _gender;
  AvailabilityFilter? _availability;

  @override
  void initState() {
    super.initState();
    _gender = widget.initialGender;
    _availability = widget.initialAvailability;
  }

  void _apply() {
    Navigator.of(context)
        .pop<DoctorFilters>((gender: _gender, availability: _availability));
  }

  void _clear() {
    setState(() {
      _gender = null;
      _availability = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = TextTheme.of(context);
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Text('Filters', style: textTheme.titleLarge),
                const Spacer(),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close),
                  tooltip: 'Close filters',
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text('Gender', style: textTheme.titleMedium),
            const SizedBox(height: 8),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                _FilterChoice(
                  icon: Icons.male,
                  label: 'Male',
                  isSelected: _gender == DoctorGenderFilter.male,
                  onSelected: (selected) => setState(() {
                    _gender = selected ? DoctorGenderFilter.male : null;
                  }),
                ),
                _FilterChoice(
                  icon: Icons.female,
                  label: 'Female',
                  isSelected: _gender == DoctorGenderFilter.female,
                  onSelected: (selected) => setState(() {
                    _gender = selected ? DoctorGenderFilter.female : null;
                  }),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Text('Availability', style: textTheme.titleMedium),
            const SizedBox(height: 8),
            Wrap(
              spacing: 10,
              runSpacing: 10,
              children: [
                _FilterChoice(
                  icon: Icons.today,
                  label: 'Available Today',
                  isSelected: _availability == AvailabilityFilter.today,
                  onSelected: (selected) => setState(() {
                    _availability = selected ? AvailabilityFilter.today : null;
                  }),
                ),
                _FilterChoice(
                  icon: Icons.event,
                  label: 'Available Tomorrow',
                  isSelected: _availability == AvailabilityFilter.tomorrow,
                  onSelected: (selected) => setState(() {
                    _availability = selected
                        ? AvailabilityFilter.tomorrow
                        : null;
                  }),
                ),
              ],
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: _clear,
                    child: const Text('Clear all'),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: _apply,
                    child: const Text('Show doctors'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _FilterChoice extends StatelessWidget {
  const new({
    required this.icon,
    required this.label,
    required this.isSelected,
    required this.onSelected,
  });

  final IconData icon;
  final String label;
  final bool isSelected;
  final ValueChanged<bool> onSelected;

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      avatar: Icon(icon, size: 18),
      label: Text(label),
      selected: isSelected,
      showCheckmark: false,
      onSelected: onSelected,
    );
  }
}
