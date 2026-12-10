import 'dart:async';

import 'package:go_router/go_router.dart';
import 'package:hms_mobile/app/app_routes.dart';
import 'package:hms_mobile/core/networking/api_exception.dart';
import 'package:hms_mobile/core/state/load_state.dart';
import 'package:hms_mobile/core/ui/load_failed_message.dart';
import 'package:hms_mobile/features/browse/state/departments_notifier.dart';
import 'package:hms_mobile/features/browse/ui/widgets/department_card.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

/// The department directory: a searchable grid of departments and counts.
class DepartmentsPage extends StatefulWidget {
  const new({super.key});

  @override
  State<DepartmentsPage> createState() => _DepartmentsPageState();
}

class _DepartmentsPageState extends State<DepartmentsPage> {
  final _searchController = TextEditingController();
  final _searchFocusNode = FocusNode();

  @override
  void dispose() {
    _searchController.dispose();
    _searchFocusNode.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final notifier = context.watch<DepartmentsNotifier>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Departments'),
        actions: [
          IconButton(
            onPressed: _searchFocusNode.requestFocus,
            icon: const Icon(Icons.search),
            tooltip: 'Search departments',
          ),
        ],
      ),
      body: switch (notifier.state) {
        Loading() => const Center(child: CircularProgressIndicator()),
        LoadFailed(:final message) => LoadFailedMessage(
          message: message,
          onRetry: notifier.load,
        ),
        Loaded() => _DepartmentsContent(
          notifier: notifier,
          searchController: _searchController,
          searchFocusNode: _searchFocusNode,
        ),
      },
    );
  }
}

class _DepartmentsContent extends StatelessWidget {
  const new({
    required this.notifier,
    required this.searchController,
    required this.searchFocusNode,
  });

  final DepartmentsNotifier notifier;
  final TextEditingController searchController;
  final FocusNode searchFocusNode;

  @override
  Widget build(BuildContext context) {
    final colorScheme = Theme.of(context).colorScheme;
    final textTheme = TextTheme.of(context);
    final departments = notifier.visibleDepartments;
    return RefreshIndicator(
      onRefresh: () => _refresh(context, notifier),
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
        children: [
          TextField(
            controller: searchController,
            focusNode: searchFocusNode,
            onChanged: notifier.search,
            textInputAction: TextInputAction.search,
            decoration: InputDecoration(
              hintText: 'Search departments...',
              prefixIcon: const Icon(Icons.search),
              filled: true,
              fillColor: colorScheme.surface,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(999),
                borderSide: BorderSide.none,
              ),
            ),
          ),
          const SizedBox(height: 16),
          if (departments.isEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 48),
              child: Text(
                'No departments match your search.',
                textAlign: TextAlign.center,
                style: textTheme.bodyMedium,
              ),
            )
          else
            LayoutBuilder(
              builder: (context, constraints) {
                final columns = constraints.maxWidth >= 560 ? 3 : 2;
                return GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  itemCount: departments.length,
                  gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: columns,
                    mainAxisSpacing: 12,
                    crossAxisSpacing: 12,
                    childAspectRatio: 0.92,
                  ),
                  itemBuilder: (context, index) {
                    final summary = departments[index];
                    return DepartmentCard(
                      summary: summary,
                      onTap: () => unawaited(
                        context.push<void>(
                          AppRoutes.departmentRoute(summary.department.id),
                        ),
                      ),
                    );
                  },
                );
              },
            ),
        ],
      ),
    );
  }

  Future<void> _refresh(
    BuildContext context,
    DepartmentsNotifier notifier,
  ) async {
    final messenger = ScaffoldMessenger.of(context);
    try {
      await notifier.refresh();
    } on ApiException catch (error) {
      messenger.showSnackBar(SnackBar(content: Text(error.message)));
    }
  }
}
