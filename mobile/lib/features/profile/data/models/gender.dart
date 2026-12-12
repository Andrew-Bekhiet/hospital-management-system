import 'package:freezed_annotation/freezed_annotation.dart';

@JsonEnum()
enum Gender {
  female('Female'),
  male('Male'),
  other('Other'),
  unknown('Prefer not to say');

  new(this.label);

  final String label;
}
