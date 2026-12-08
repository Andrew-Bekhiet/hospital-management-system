sealed class LoadState<T> {
  const new();
}

final class Loading<T> extends LoadState<T> {
  const new();
}

final class Loaded<T> extends LoadState<T> {
  const new(this.data);

  final T data;
}

final class LoadFailed<T> extends LoadState<T> {
  const new(this.message);

  final String message;
}
