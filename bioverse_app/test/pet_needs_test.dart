import 'package:bioverse_app/features/pet/pet_needs.dart';
import 'package:bioverse_app/features/pet/species_guide.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final t0 = DateTime(2026, 12, 1, 8);
  const clock = NeedClock(meal: Duration(hours: 6), clean: Duration(hours: 12), play: Duration(hours: 8));
  final full = PetNeeds(fullness: 1, cleanliness: 1, happiness: 1, at: t0);

  test('a meter reaches "wants" exactly one period after being full', () {
    final later = full.decayed(t0.add(const Duration(hours: 6)), clock);
    expect(later.fullness, closeTo(0.5, 1e-9));
    expect(later.cleanliness, closeTo(0.75, 1e-9));
    expect(later.happiness, closeTo(1 - 6 / 16, 1e-9));
    expect(later.wants(CareAction.feed), isFalse);
    expect(full.decayed(t0.add(const Duration(hours: 7)), clock).wants(CareAction.feed), isTrue);
  });

  test('meters never go below zero and ignore clock going backwards', () {
    final week = full.decayed(t0.add(const Duration(days: 7)), clock);
    expect([week.fullness, week.cleanliness, week.happiness], everyElement(0));
    expect(full.decayed(t0.subtract(const Duration(hours: 3)), clock), same(full));
  });

  test('a recently fed pet is still full; refilling decays the others first', () {
    final fed = PetNeeds.fresh(t0).refilled(CareAction.feed, t0, clock);
    expect(fed.satisfied(CareAction.feed), isTrue);
    expect(fed.decayed(t0.add(const Duration(hours: 2)), clock).satisfied(CareAction.feed), isTrue);
    expect(fed.decayed(t0.add(const Duration(hours: 3)), clock).satisfied(CareAction.feed), isFalse);

    final refilled = full.refilled(CareAction.play, t0.add(const Duration(hours: 6)), clock);
    expect(refilled.happiness, 1);
    expect(refilled.fullness, closeTo(0.5, 1e-9));
  });

  test('most urgent need is the lowest one below the threshold', () {
    final n = PetNeeds(fullness: 0.3, cleanliness: 0.1, happiness: 0.9, at: t0);
    expect(n.mostUrgent, CareAction.clean);
    expect(full.mostUrgent, isNull);
    expect(PetNeeds.fresh(t0).mostUrgent, isNotNull);
  });

  test('species clocks follow how often the real animal eats', () {
    expect(SpeciesGuide.of('seahorse').clock.meal, lessThan(SpeciesGuide.of('turtle').clock.meal));
    expect(SpeciesGuide.of('crab').clock.meal, greaterThan(SpeciesGuide.of('clownfish').clock.meal));
  });

  test('needs persist per pet id', () async {
    SharedPreferences.setMockInitialValues({});
    const store = PetNeedsStore();
    final saved = PetNeeds(fullness: 0.9, cleanliness: 0.2, happiness: 0.6, at: t0);
    await store.save('pet-a', saved);

    final a = await store.load('pet-a', t0);
    expect([a.fullness, a.cleanliness, a.happiness, a.at], [0.9, 0.2, 0.6, t0]);

    final b = await store.load('pet-b', t0);
    expect(b.fullness, PetNeeds.fresh(t0).fullness);
  });

  test('corrupt stored needs fall back to fresh ones', () async {
    SharedPreferences.setMockInitialValues({PetNeedsStore.keyFor('x'): 'not json'});
    final n = await const PetNeedsStore().load('x', t0);
    expect(n.fullness, PetNeeds.fresh(t0).fullness);
  });
}
