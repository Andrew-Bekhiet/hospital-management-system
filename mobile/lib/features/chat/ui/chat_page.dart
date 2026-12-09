import 'package:material_ui/material_ui.dart';

class ChatPage extends StatelessWidget {
  const new({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Chat with Lily')),
      body: const SizedBox.shrink(),
    );
  }
}
