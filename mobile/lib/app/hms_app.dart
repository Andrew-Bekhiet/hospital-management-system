import 'package:dio/dio.dart';
import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_dependencies.dart';
import 'package:hms_mobile/app/app_router.dart';
import 'package:hms_mobile/core/files/document_opener.dart';
import 'package:hms_mobile/core/session/session.dart';
import 'package:hms_mobile/core/theme/app_theme.dart';
import 'package:hms_mobile/core/theme/theme_controller.dart';
import 'package:hms_mobile/features/appointments/data/appointments_api.dart';
import 'package:hms_mobile/features/appointments/data/appointments_repository.dart';
import 'package:hms_mobile/features/auth/data/auth_api.dart';
import 'package:hms_mobile/features/auth/data/auth_repository.dart';
import 'package:hms_mobile/features/browse/data/browse_api.dart';
import 'package:hms_mobile/features/browse/data/browse_repository.dart';
import 'package:hms_mobile/features/chat/data/chat_api.dart';
import 'package:hms_mobile/features/chat/data/chat_repository.dart';
import 'package:hms_mobile/features/health_records/data/health_records_api.dart';
import 'package:hms_mobile/features/health_records/data/health_records_repository.dart';
import 'package:hms_mobile/features/notifications/data/notifications_api.dart';
import 'package:hms_mobile/features/notifications/data/notifications_repository.dart';
import 'package:hms_mobile/features/profile/data/profile_api.dart';
import 'package:hms_mobile/features/profile/data/profile_repository.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

class HmsApp extends StatefulWidget {
  const new({required this.dependencies, super.key});

  final AppDependencies dependencies;

  @override
  State<HmsApp> createState() => _HmsAppState();
}

class _HmsAppState extends State<HmsApp> {
  late final GoRouter _router = createAppRouter(widget.dependencies.session);

  @override
  void dispose() {
    _router.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        Provider.value(value: widget.dependencies.dio),
        ChangeNotifierProvider.value(value: widget.dependencies.session),
        ChangeNotifierProvider<ThemeController>.value(
          value: widget.dependencies.theme,
        ),
        Provider<DocumentOpener>.value(
          value: widget.dependencies.documentOpener,
        ),
        Provider<AuthRepository>(
          create: (context) => AuthRepository(
            AuthApi(context.read<Dio>()),
            context.read<Session>(),
          ),
        ),
        Provider<AppointmentsRepository>(
          create: (context) =>
              AppointmentsRepository(AppointmentsApi(context.read<Dio>())),
        ),
        Provider<BrowseRepository>(
          create: (context) => BrowseRepository(BrowseApi(context.read<Dio>())),
        ),
        Provider<ChatRepository>(
          create: (context) => ChatRepository(ChatApi(context.read<Dio>())),
        ),
        Provider<ProfileRepository>(
          create: (context) =>
              ProfileRepository(ProfileApi(context.read<Dio>())),
        ),
        Provider<HealthRecordsRepository>(
          create: (context) => HealthRecordsRepository(
            HealthRecordsApi(context.read<Dio>()),
            context.read<ProfileRepository>(),
          ),
        ),
        Provider<NotificationsRepository>(
          create: (context) =>
              NotificationsRepository(NotificationsApi(context.read<Dio>())),
        ),
      ],
      child: Consumer<ThemeController>(
        builder: (context, theme, _) => MaterialApp.router(
          title: 'Balshifa Hospital',
          theme: AppTheme.lightMode,
          darkTheme: AppTheme.darkMode,
          themeMode: theme.mode,
          routerConfig: _router,
        ),
      ),
    );
  }
}
