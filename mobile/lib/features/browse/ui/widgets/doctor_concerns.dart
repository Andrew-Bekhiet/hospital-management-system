import 'package:material_ui/material_ui.dart';

/// Areas of concern shown for a specialty, before any appointment. The API
/// carries no tags, so they follow the doctor's specialty.
const _concernsBySpecialty = <String, List<String>>{
  'cardio': ['Heart', 'Chest'],
  'derm': ['Skin', 'Hair', 'Nails'],
  'pediat': ['Child health', 'Growth'],
  'neurolog': ['Brain', 'Nerves'],
  'pulmo': ['Lungs', 'Breathing'],
  'dent': ['Teeth', 'Gums'],
  'ortho': ['Bones', 'Joints'],
  'gastro': ['Stomach', 'Digestion'],
  'ophthal': ['Eyes', 'Vision'],
  'ent': ['Ear', 'Nose', 'Throat'],
};

List<String> concernsForSpecialty(String specialty) {
  final normalized = specialty.toLowerCase();
  for (final entry in _concernsBySpecialty.entries) {
    if (normalized.contains(entry.key)) return entry.value;
  }
  return const [];
}

IconData concernIcon(String concern) => switch (concern.toLowerCase()) {
  'heart' => Icons.favorite,
  'chest' => Icons.monitor_heart,
  'skin' => Icons.spa,
  'hair' => Icons.content_cut,
  'nails' => Icons.back_hand,
  'brain' => Icons.psychology,
  'nerves' => Icons.bolt,
  'lungs' => Icons.air,
  'breathing' => Icons.waves,
  'teeth' => Icons.sentiment_satisfied_alt,
  'gums' => Icons.medical_services,
  'child health' => Icons.child_care,
  'growth' => Icons.trending_up,
  'bones' => Icons.accessibility_new,
  'joints' => Icons.healing,
  'stomach' => Icons.restaurant,
  'digestion' => Icons.restaurant,
  'eyes' => Icons.visibility,
  'vision' => Icons.remove_red_eye,
  'ear' => Icons.hearing,
  'nose' => Icons.air,
  'throat' => Icons.record_voice_over,
  _ => Icons.healing,
};
