import 'dart:developer';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';

/// Opens the device's phone dialer for [phone], or shows a snackbar with the
/// number when nothing on the device can place a call.
Future<void> launchPhoneCall(
  BuildContext context, {
  required String label,
  required String phone,
}) async {
  final messenger = ScaffoldMessenger.of(context);
  final uri = Uri(scheme: 'tel', path: phone.replaceAll(' ', ''));
  try {
    if (await launchUrl(uri)) return;
  } on PlatformException catch (error) {
    // Android throws, rather than returning false, when nothing can dial.
    log('Could not dial $label', error: error);
  }
  messenger.showSnackBar(
    SnackBar(content: Text('Could not start a call. Dial $phone.')),
  );
}
