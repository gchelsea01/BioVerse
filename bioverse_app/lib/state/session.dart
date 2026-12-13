import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../core/utils/format.dart';
import '../models/gamification.dart';
import '../models/user.dart';
import 'services.dart';

enum SessionStatus { loading, onboarding, signedOut, signedIn }

/// Who is logged in plus the small bits of state shown on many screens
/// (points, streak, primary pet). Screens call the refresh methods after
/// actions that change them.
class Session extends ChangeNotifier {
  Session(this.services) {
    services.api.onSessionExpired = () {
      _clear();
      status = SessionStatus.signedOut;
      notifyListeners();
    };
  }

  final Services services;
  static const _onboardingKey = 'onboarding_done';

  SessionStatus status = SessionStatus.loading;
  UserProfile? user;
  VirtualPet? pet;
  Streak streak = const Streak();
  bool petLoaded = false;

  /// USD→IDR rate for showing USD-priced items in rupiah (null until loaded).
  double? usdToIdr;

  int get points => user?.points ?? 0;

  /// Formats a price in the user's currency. Projects and leaderboards are
  /// priced in USD; users who prefer rupiah see the converted amount (the
  /// same rate the backend charges with) instead of a mix of dollars and rupiah.
  String price(double amount, String currency) {
    final want = user?.currency ?? 'IDR';
    final rate = usdToIdr;
    if (currency == 'USD' && want == 'IDR' && rate != null) return Fmt.money(amount * rate, 'IDR');
    return Fmt.money(amount, currency);
  }

  Future<void> refreshRates() async {
    try {
      usdToIdr = await services.donations.usdToIdr();
      notifyListeners();
    } catch (_) {
      // Prices fall back to their own currency.
    }
  }

  Future<void> bootstrap() async {
    refreshRates();
    final prefs = await SharedPreferences.getInstance();
    await services.api.tokens.load();
    if (services.api.tokens.hasSession) {
      try {
        user = await services.user.me();
        status = SessionStatus.signedIn;
        notifyListeners();
        refreshGame();
        return;
      } catch (_) {
        // Expired or offline: fall through to login.
      }
    }
    status = (prefs.getBool(_onboardingKey) ?? false) ? SessionStatus.signedOut : SessionStatus.onboarding;
    notifyListeners();
  }

  Future<void> finishOnboarding() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_onboardingKey, true);
    status = SessionStatus.signedOut;
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final result = await services.auth.login(email, password);
    await _signedIn(result.user);
  }

  Future<void> loginWithGoogle(String idToken) async {
    final result = await services.auth.googleLogin(idToken);
    await _signedIn(result.user);
  }

  Future<void> register({
    required String fullName,
    required String email,
    required String password,
    String? referral,
  }) async {
    final result = await services.auth.register(
      fullName: fullName,
      email: email,
      password: password,
      referralCode: referral,
    );
    await _signedIn(result.user);
  }

  Future<void> _signedIn(UserProfile? fromAuth) async {
    user = fromAuth ?? await services.user.me();
    status = SessionStatus.signedIn;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool(_onboardingKey, true);
    notifyListeners();
    refreshGame();
  }

  Future<void> logout() async {
    try {
      await services.auth.logout();
    } catch (_) {
      // Tokens are cleared regardless.
    }
    _clear();
    status = SessionStatus.signedOut;
    notifyListeners();
  }

  Future<void> deleteAccount() async {
    await services.user.deleteAccount();
    _clear();
    status = SessionStatus.signedOut;
    notifyListeners();
  }

  void _clear() {
    user = null;
    pet = null;
    petLoaded = false;
    streak = const Streak();
  }

  Future<void> refreshUser() async {
    try {
      user = await services.user.me();
      notifyListeners();
    } catch (_) {}
  }

  void setUser(UserProfile value) {
    user = value;
    notifyListeners();
  }

  void setPoints(int balance) {
    user = user?.copyWith(points: balance);
    notifyListeners();
  }

  /// Loads pet and streak; failures leave the previous values.
  Future<void> refreshGame() async {
    await Future.wait([refreshPet(), refreshStreak()]);
  }

  Future<void> refreshPet() async {
    try {
      final pets = await services.game.pets();
      pet = pets.isEmpty ? null : pets.firstWhere((p) => p.isPrimary, orElse: () => pets.first);
    } catch (_) {}
    petLoaded = true;
    notifyListeners();
  }

  void setPet(VirtualPet value) {
    pet = value;
    petLoaded = true;
    notifyListeners();
  }

  Future<void> refreshStreak() async {
    try {
      streak = await services.game.streak();
      notifyListeners();
    } catch (_) {}
  }
}
