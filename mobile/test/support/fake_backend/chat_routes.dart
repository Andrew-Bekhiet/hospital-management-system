import 'package:hms_mobile/core/networking/mock/mock_route.dart';
import 'package:hms_mobile/core/networking/mock/mock_store.dart';

/// Matches the real `POST /lily/chat` contract for widget and integration tests.
final chatRoutes = <MockRoute>[
  MockRoute('POST', '/lily/chat', requirePatient(_reply)),
];

MockResponse _reply(MockRequest request, MockAccount _) {
  final rawMessage = request.body['message'];
  final message = rawMessage is String ? rawMessage.trim() : '';
  if (message.isEmpty) {
    return const MockResponse(400, {
      'message': 'Request validation failed.',
      'errors': {
        'message': ['Message is required.'],
      },
    });
  }

  final history = request.body['history'];
  if (history != null) {
    if (history is! List || history.length > 12) {
      return const MockResponse(400, {
        'message': 'Request validation failed.',
        'errors': {
          'history': ['History must contain at most 12 messages.'],
        },
      });
    }
    for (final (index, item) in history.indexed) {
      if (item is! Map) {
        return const MockResponse(400, {
          'message': 'Request validation failed.',
        });
      }
      if (item.containsKey('clarifying') && item['role'] != 'lily') {
        return MockResponse(400, {
          'message': 'Request validation failed.',
          'errors': {
            'history.$index.clarifying': [
              'Clarifying is only valid on Lily messages.',
            ],
          },
        });
      }
    }
  }

  final lower = message.toLowerCase();
  if (_emergencyPhrases.any(lower.contains)) {
    return const MockResponse(200, {
      'reply':
          'This may be an emergency. Call an ambulance on 123 or our ER on '
          '222-3333-4444 now.',
      'department': null,
      'needs_clarification': false,
      'is_emergency': true,
      'er_phone': '222-3333-4444',
      'ambulance_phone': '123',
    });
  }

  if (lower.contains('rash') ||
      lower.contains('skin') ||
      lower.contains('itch')) {
    return const MockResponse(200, {
      'reply':
          'For a skin concern, Dermatology can help. Would you like to see '
          'our doctors?',
      'department': 'Dermatology',
      'needs_clarification': false,
      'is_emergency': false,
    });
  }

  if (lower.contains('heart') || lower.contains('blood pressure')) {
    return const MockResponse(200, {
      'reply': 'Cardiology can help with that concern.',
      'department': 'Cardiology',
      'needs_clarification': false,
      'is_emergency': false,
    });
  }

  if (lower.contains('unwell') || lower.contains('pain')) {
    return const MockResponse(200, {
      'reply': 'Where does it hurt and how long has it lasted?',
      'department': null,
      'needs_clarification': true,
      'is_emergency': false,
    });
  }

  return const MockResponse(200, {
    'reply':
        'Outpatient clinics are open Saturday to Thursday from 9:00 to 17:00.',
    'department': null,
    'needs_clarification': false,
    'is_emergency': false,
  });
}

const _emergencyPhrases = [
  'chest pain',
  'chest pressure',
  "can't breathe",
  'cannot breathe',
];
