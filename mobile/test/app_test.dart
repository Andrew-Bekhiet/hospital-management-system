import 'package:flutter_test/flutter_test.dart';
import 'package:hms_mobile/main.dart';

void main() {
  testWidgets('app starts on the home screen', (tester) async {
    await tester.pumpWidget(const HmsApp());

    expect(find.text('Hospital Management System'), findsOneWidget);
  });
}
