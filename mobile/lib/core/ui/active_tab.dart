import 'package:material_ui/material_ui.dart';

/// The tab the patient is looking at right now.
///
/// A screen that shows data changed somewhere else — a booking made in Browse,
/// a queue ticket the receptionist created at check-in — reloads when its tab
/// becomes the active one, instead of waiting for a pull to refresh.
class ActiveTab extends InheritedWidget {
  const new({required this.index, required super.child, super.key});

  final int index;

  /// Whether the tab at [index] is on screen. False for a page outside the
  /// shell, such as a pushed detail screen.
  static bool isActive(BuildContext context, int index) =>
      context.dependOnInheritedWidgetOfExactType<ActiveTab>()?.index == index;

  @override
  bool updateShouldNotify(ActiveTab oldWidget) => index != oldWidget.index;
}

/// Calls [onTabActivated] when the screen's tab comes back on screen.
///
/// The first build of the tab is not a return: the screen is already loading
/// what it needs, so it would fetch twice.
mixin RefreshOnTabActivation<T extends StatefulWidget> on State<T> {
  /// The bottom-bar tab this screen belongs to.
  int get tabIndex;

  /// Fetches what may have changed while the patient was on another tab.
  void onTabActivated();

  /// Whether the tab was on screen last time dependencies changed; null until
  /// the first build.
  bool? _wasActive;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final isActive = ActiveTab.isActive(context, tabIndex);
    if (isActive && _wasActive == false) onTabActivated();
    _wasActive = isActive;
  }
}
