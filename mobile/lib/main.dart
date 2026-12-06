import 'package:hms_mobile/core/networking/api_client.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

void main() {
  runApp(
    Provider(
      create: (_) => ApiClient(baseUrl: 'http://10.0.2.2:8000/api/v1'),
      child: const HmsApp(),
    ),
  );
}

class HmsApp extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HMS',
      theme: ThemeData(colorSchemeSeed: const Color(0xFF0F6CBD)),
      home: const Scaffold(
        body: Center(child: Text('Hospital Management System')),
      ),
    );
  }
}
