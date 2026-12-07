import 'package:hms_mobile/app/app_dependencies.dart';
import 'package:hms_mobile/app/hms_app.dart';
import 'package:material_ui/material_ui.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final dependencies = await AppDependencies.load();
  runApp(HmsApp(dependencies: dependencies));
}
