import 'dart:convert';

import 'package:shared_preferences/shared_preferences.dart';

/// The three ways to care for a pet. [name] is the backend's
/// `interaction_type`.
enum CareAction { feed, clean, play }

/// How long each need takes to go from fully met to "wants it" (half full).
/// Set per species from how often the real animal eats, how fast trash
/// builds up in its habitat, and how much enrichment it needs.
class NeedClock {
  const NeedClock({required this.meal, this.clean = const Duration(hours: 12), required this.play});
  final Duration meal;
  final Duration clean;
  final Duration play;

  Duration operator [](CareAction a) => switch (a) {
    CareAction.feed => meal,
    CareAction.clean => clean,
    CareAction.play => play,
  };
}

/// Local, Widgetable-style needs meters (0 to 1). They only decide what the
/// pet wants and which tips to show; the server's health and XP stay the
/// source of truth for growth.
class PetNeeds {
  const PetNeeds({required this.fullness, required this.cleanliness, required this.happiness, required this.at});

  /// A pet seen for the first time on this device wants a bit of everything.
  factory PetNeeds.fresh(DateTime now) => PetNeeds(fullness: 0.4, cleanliness: 0.4, happiness: 0.4, at: now);

  final double fullness;
  final double cleanliness;
  final double happiness;

  /// When these values were measured.
  final DateTime at;

  /// Below this the pet asks for it.
  static const wantsBelow = 0.5;

  /// From this on the pet politely says no (it is full, the habitat is clean,
  /// or it is content and needs quiet time).
  static const satisfiedFrom = 0.8;

  double operator [](CareAction a) => switch (a) {
    CareAction.feed => fullness,
    CareAction.clean => cleanliness,
    CareAction.play => happiness,
  };

  bool wants(CareAction a) => this[a] < wantsBelow;
  bool satisfied(CareAction a) => this[a] >= satisfiedFrom;

  /// The need that is lowest and below [wantsBelow], if any.
  CareAction? get mostUrgent {
    CareAction? pick;
    for (final a in CareAction.values) {
      if (wants(a) && (pick == null || this[a] < this[pick])) pick = a;
    }
    return pick;
  }

  /// Each meter drains linearly from 1 to 0 over twice its [NeedClock]
  /// period, so it reaches [wantsBelow] exactly one period after being full.
  PetNeeds decayed(DateTime now, NeedClock clock) {
    final elapsed = now.difference(at);
    if (elapsed <= Duration.zero) return this;
    double drain(double v, Duration period) =>
        (v - elapsed.inMilliseconds / (2 * period.inMilliseconds)).clamp(0.0, 1.0).toDouble();
    return PetNeeds(
      fullness: drain(fullness, clock.meal),
      cleanliness: drain(cleanliness, clock.clean),
      happiness: drain(happiness, clock.play),
      at: now,
    );
  }

  /// Decays to [now], then fills [action]'s meter.
  PetNeeds refilled(CareAction action, DateTime now, NeedClock clock) {
    final d = decayed(now, clock);
    return PetNeeds(
      fullness: action == CareAction.feed ? 1 : d.fullness,
      cleanliness: action == CareAction.clean ? 1 : d.cleanliness,
      happiness: action == CareAction.play ? 1 : d.happiness,
      at: now,
    );
  }

  Map<String, Object> toJson() => {
    'fullness': fullness,
    'cleanliness': cleanliness,
    'happiness': happiness,
    'at': at.millisecondsSinceEpoch,
  };

  static PetNeeds? fromJson(Object? j) {
    if (j is! Map) return null;
    double? v(String k) => (j[k] as num?)?.toDouble().clamp(0.0, 1.0).toDouble();
    final f = v('fullness'), c = v('cleanliness'), h = v('happiness'), at = j['at'];
    if (f == null || c == null || h == null || at is! int) return null;
    return PetNeeds(fullness: f, cleanliness: c, happiness: h, at: DateTime.fromMillisecondsSinceEpoch(at));
  }
}

/// Persists [PetNeeds] per pet id on this device.
class PetNeedsStore {
  const PetNeedsStore();

  static String keyFor(String petId) => 'pet_needs_$petId';

  Future<PetNeeds> load(String petId, DateTime now) async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(keyFor(petId));
    if (raw == null) return PetNeeds.fresh(now);
    try {
      return PetNeeds.fromJson(jsonDecode(raw)) ?? PetNeeds.fresh(now);
    } on FormatException {
      return PetNeeds.fresh(now);
    }
  }

  Future<void> save(String petId, PetNeeds needs) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(keyFor(petId), jsonEncode(needs.toJson()));
  }
}
