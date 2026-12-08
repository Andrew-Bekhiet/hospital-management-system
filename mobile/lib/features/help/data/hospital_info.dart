// Static until the backend serves hospital information; the hospital and
// its numbers are fictional, except 123, Egypt's public ambulance number.

typedef HospitalContact = ({String label, String phone});
typedef FrequentQuestion = ({String question, String answer});

const hospitalName = 'HMS Demo Hospital';
const hospitalAddress = '1 Demo Street, Nasr City, Cairo';
const openingHours = [
  'Emergency department: open 24 hours',
  'Outpatient clinics: Saturday to Thursday, 9 AM to 9 PM',
];

const List<HospitalContact> hospitalContacts = [
  (label: 'Emergency', phone: '123'),
  (label: 'Reception', phone: '+20 2 1234 5678'),
  (label: 'Lab', phone: '+20 2 1234 5679'),
];

const List<FrequentQuestion> frequentQuestions = [
  (
    question: 'How do I book an appointment?',
    answer:
        'Choose a department and a doctor, then pick a free slot. The '
        'reception confirms it and you get a notification.',
  ),
  (
    question: 'How do I cancel an appointment?',
    answer:
        'Open the appointment and tap Cancel, or call the reception at '
        'least one day before.',
  ),
  (
    question: 'When are lab results ready?',
    answer:
        'Your doctor reviews every result first. You get a notification '
        'once it is released, and it appears under Health records, Lab tests.',
  ),
  (
    question: 'Where do I find my visit records?',
    answer:
        'Under Health records, Visits. Tap a visit to open its record as a '
        'PDF.',
  ),
  (
    question: 'What should I do in an emergency?',
    answer:
        'Call 123 or come straight to the emergency department, which is '
        'open 24 hours. Do not wait for an appointment.',
  ),
];
