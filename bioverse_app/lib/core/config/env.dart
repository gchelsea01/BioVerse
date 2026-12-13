/// Build-time configuration. Override with
/// `flutter run --dart-define=API_BASE_URL=http://10.0.2.2:8080/v1`.
class Env {
  Env._();

  static const apiBaseUrl = String.fromEnvironment('API_BASE_URL', defaultValue: 'https://api.ourprojects.my.id/v1');

  static const googleServerClientId = String.fromEnvironment('GOOGLE_SERVER_CLIENT_ID');

  /// Release name shown to beta testers and attached to every bug report.
  /// Keep in step with `version:` in `pubspec.yaml`.
  static const appVersion = String.fromEnvironment('APP_VERSION', defaultValue: '1.0.0-beta.1+2');

  /// Which track this build came from: `beta` for closed testing builds,
  /// `production` for public store releases.
  static const releaseChannel = String.fromEnvironment('RELEASE_CHANNEL', defaultValue: 'beta');

  /// Public bug/feedback form handed to beta testers. Empty hides the button,
  /// so a production build never advertises the beta form.
  static const feedbackFormUrl = String.fromEnvironment('FEEDBACK_FORM_URL', defaultValue: '');

  /// True when this build is part of the closed beta programme.
  static bool get isBeta => releaseChannel == 'beta';
}
