import 'dart:convert';
import 'dart:typed_data';

/// A one-page PDF showing [lines], standing in for the files staff upload,
/// so the demo opens a real document in the phone's PDF viewer.
Uint8List mockPdf(List<String> lines) {
  final text = [
    'BT /F1 14 Tf 72 760 Td 20 TL',
    for (final line in lines) '(${_escape(line)}) Tj T*',
    'ET',
  ].join('\n');
  const page =
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] '
      '/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>';
  final objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    page,
    '<< /Length ${text.length} >>\nstream\n$text\nendstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];

  final pdf = StringBuffer('%PDF-1.4\n');
  final offsets = <int>[];
  for (final (index, object) in objects.indexed) {
    offsets.add(pdf.length);
    pdf.write('${index + 1} 0 obj\n$object\nendobj\n');
  }
  final xrefOffset = pdf.length;
  pdf
    ..write('xref\n0 ${objects.length + 1}\n0000000000 65535 f \n')
    ..writeAll(
      offsets.map((o) => '${o.toString().padLeft(10, '0')} 00000 n \n'),
    )
    ..write('trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n')
    ..write('startxref\n$xrefOffset\n%%EOF\n');
  return Uint8List.fromList(latin1.encode(pdf.toString()));
}

String _escape(String line) =>
    line.replaceAll(r'\', r'\\').replaceAll('(', r'\(').replaceAll(')', r'\)');
