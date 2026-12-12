import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';
import 'package:hms_mobile/features/chat/ui/widgets/lily_avatar.dart';
import 'package:material_ui/material_ui.dart';

import '../../support/flaky_adapter.dart';
import '../../support/test_app.dart';

void main() {
  testWidgets('opening chat shows Lily avatar in app bar and no extra menus', (
    tester,
  ) async {
    await pumpChat(tester, seededStore());

    expect(
      find.descendant(
        of: find.byType(AppBar),
        matching: find.byType(LilyAvatar),
      ),
      findsOneWidget,
    );
    expect(find.text('Lily'), findsOneWidget);
    expect(find.text('Hospital Assistant'), findsOneWidget);
    // Welcome message uses Lily's flower avatar.
    expect(find.byType(LilyAvatar), findsNWidgets(2));
    // No three-dots menu or file attachment sender.
    expect(find.byIcon(Icons.more_vert), findsNothing);
    expect(find.byIcon(Icons.attach_file), findsNothing);
  });

  testWidgets('patient can send a message and see Lily reply with avatar', (
    tester,
  ) async {
    await pumpChat(tester, seededStore());

    await sendChatMessage(tester, 'What are the clinic hours?');

    expect(find.text('What are the clinic hours?'), findsOneWidget);
    expect(
      find.text(
        'Outpatient clinics are open Saturday to Thursday from 9:00 to 17:00.',
      ),
      findsOneWidget,
    );
    // AppBar avatar + welcome avatar + reply avatar.
    expect(find.byType(LilyAvatar), findsNWidgets(3));
  });

  testWidgets('suggested department button opens that department doctors', (
    tester,
  ) async {
    await pumpChat(tester, seededStore());

    await sendChatMessage(tester, 'I have an itchy skin rash.');

    final button = find.widgetWithText(FilledButton, 'See Dermatology doctors');
    expect(button, findsOneWidget);

    await tester.tap(button);
    await tester.pumpAndSettle();

    expect(find.text('Dermatology'), findsAtLeastNWidgets(1));
    expect(find.text('Dr. Omar Saleh'), findsOneWidget);
  });

  testWidgets('emergency reply shows ER and ambulance contacts prominently', (
    tester,
  ) async {
    await pumpChat(tester, seededStore());

    await sendChatMessage(tester, 'I have chest pain');

    expect(find.text('Emergency contact'), findsOneWidget);
    expect(find.text('Call ER (222-3333-4444)'), findsOneWidget);
    expect(find.text('Call Ambulance (123)'), findsOneWidget);
  });

  testWidgets('multi-turn chat sends bounded history without user clarifying', (
    tester,
  ) async {
    final store = seededStore();
    final recorder = _RecordingAdapter(fakeBackendFor(store));
    await pumpChat(tester, store, adapter: recorder);

    await sendChatMessage(tester, 'I feel unwell.');
    expect(
      find.text('Where does it hurt and how long has it lasted?'),
      findsOneWidget,
    );

    await sendChatMessage(tester, 'I have a rash on my arm.');
    expect(find.text('See Dermatology doctors'), findsOneWidget);

    final chatBodies = recorder.chatBodies;
    expect(chatBodies, hasLength(2));
    expect(chatBodies.first['history'], isNull);
    expect(chatBodies.last['history'], [
      {'role': 'user', 'text': 'I feel unwell.'},
      {
        'role': 'lily',
        'text': 'Where does it hurt and how long has it lasted?',
        'clarifying': true,
      },
    ]);
  });

  testWidgets('failed send shows API error and keeps message in input', (
    tester,
  ) async {
    final store = seededStore();
    await pumpChat(
      tester,
      store,
      adapter: FlakyAdapter(fakeBackendFor(store), onlyPath: '/lily/chat'),
    );

    await sendChatMessage(tester, 'Hello Lily');

    expect(
      find.text(
        'Could not reach the server. Check your connection and try again.',
      ),
      findsOneWidget,
    );
    final field = tester.widget<TextField>(find.byType(TextField));
    expect(field.controller?.text, 'Hello Lily');
  });
}

Future<void> pumpChat(
  WidgetTester tester,
  MockStore store, {
  HttpClientAdapter? adapter,
}) async {
  tester.view.physicalSize = const Size(800, 1400);
  tester.view.devicePixelRatio = 1;
  addTearDown(tester.view.reset);
  await pumpHmsApp(
    tester,
    store: store,
    storedToken: issueSeededPatientToken(store),
    adapter: adapter,
  );
  await tester.tap(
    find.bySemanticsLabel('Need help? Chat with our chatbot Lily'),
  );
  await tester.pumpAndSettle();
}

Future<void> sendChatMessage(WidgetTester tester, String text) async {
  await tester.enterText(find.byType(TextField), text);
  await tester.pump();
  await tester.tap(find.byTooltip('Send message'));
  await tester.pumpAndSettle();
}

class _RecordingAdapter implements HttpClientAdapter {
  new(this._inner);

  final HttpClientAdapter _inner;
  final List<Map<String, Object?>> chatBodies = [];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    final bytes = requestStream == null
        ? Uint8List(0)
        : Uint8List.fromList([
            await for (final chunk in requestStream) ...chunk,
          ]);
    if (options.path == '/lily/chat' && bytes.isNotEmpty) {
      final decoded = jsonDecode(utf8.decode(bytes)) as Map<String, Object?>;
      chatBodies.add(decoded);
    }
    return await _inner.fetch(
      options,
      bytes.isEmpty ? null : Stream.value(bytes),
      cancelFuture,
    );
  }

  @override
  void close({bool force = false}) => _inner.close(force: force);
}
