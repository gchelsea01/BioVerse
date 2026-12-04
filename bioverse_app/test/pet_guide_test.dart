import 'dart:io';

import 'package:bioverse_app/core/widgets/pet_art.dart';
import 'package:bioverse_app/features/pet/species_guide.dart';
import 'package:bioverse_app/models/conservation.dart';
import 'package:bioverse_app/models/gamification.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const speciesIds = [
    'turtle',
    'clownfish',
    'manta_ray',
    'crab',
    'seahorse',
    'hornbill',
    'deer',
    'orangutan',
    'sun_bear',
  ];

  test('all nine backend species have a guide and their own mascot', () {
    expect(SpeciesGuide.all.map((g) => g.id), unorderedEquals(speciesIds));
    expect(petMascots, unorderedEquals(speciesIds));
    for (final id in speciesIds) {
      expect(SpeciesGuide.of(id).id, id);
      expect(petAssetFor(id), 'assets/images/pet_$id.svg');
    }
  });

  test('each guide teaches feeding, threats, help and fun facts', () {
    for (final g in SpeciesGuide.all) {
      final why = g.id;
      expect(g.status, isNotNull, reason: why);
      expect(g.ecosystem, PetSpecies.ecosystemFor(g.id), reason: why);
      expect(g.foods.length, greaterThanOrEqualTo(2), reason: why);
      expect(g.wrongFoods.length, greaterThanOrEqualTo(2), reason: why);
      expect(g.foods.keys.toSet().intersection(g.wrongFoods.keys.toSet()), isEmpty, reason: why);
      expect(g.foods.keys.where((f) => f.isJunk), isEmpty, reason: '$why eats junk food');
      for (final text in [...g.foods.values, ...g.wrongFoods.values, ...g.trash.values]) {
        expect(text.trim(), isNotEmpty, reason: why);
      }
      expect(g.trash.length, 3, reason: why);
      expect(g.threats, isNotEmpty, reason: why);
      expect(g.help, isNotEmpty, reason: why);
      expect(g.funFacts.length, greaterThanOrEqualTo(2), reason: why);
      expect(g.clock.meal, greaterThan(Duration.zero), reason: why);
    }
  });

  test('habitats get the right litter', () {
    expect(SpeciesGuide.of('turtle').trash.keys, unorderedEquals([Trash.bottle, Trash.net, Trash.can]));
    expect(SpeciesGuide.of('crab').trash.keys, unorderedEquals([Trash.bottle, Trash.net, Trash.can]));
    expect(SpeciesGuide.of('sun_bear').trash.keys, unorderedEquals([Trash.snare, Trash.can, Trash.bottle]));
    expect(SpeciesGuide.of('sun_bear').trash[Trash.snare], contains('sun bear'));
  });

  test('IUCN statuses match the Red List', () {
    String? s(String id) => SpeciesGuide.of(id).status?.label;
    expect(s('turtle'), 'Least concern'); // downlisted from endangered in Oct 2025
    expect(s('orangutan'), 'Critically endangered');
    expect(s('sun_bear'), 'Vulnerable');
    expect(s('hornbill'), 'Vulnerable');
    expect(s('manta_ray'), 'Vulnerable');
    expect(s('seahorse'), 'Vulnerable');
    expect(s('deer'), 'Least concern');
    expect(s('clownfish'), 'Least concern');
    expect(s('crab'), 'Not evaluated');
  });

  test('legacy and unknown species fall back to existing art and a guide', () {
    expect(petAssetFor('coral'), 'assets/images/pet_coral_blue.svg');
    expect(petAssetFor('mangrove'), 'assets/images/pet_coral_green.svg');
    expect(petAssetFor('tree'), 'assets/images/pet_tree.svg');
    expect(petAssetFor('unknown'), 'assets/images/pet_coral_blue.svg');
    expect(SpeciesGuide.of('coral').ecosystem, Ecosystem.coral);
    expect(SpeciesGuide.of('mangrove').id, 'crab');
    expect(SpeciesGuide.of('tree').id, 'hornbill');
    for (final id in ['coral', 'mangrove', 'tree', 'unknown']) {
      expect(File(petAssetFor(id)).existsSync(), isTrue, reason: id);
    }
  });

  test('mid-sentence names keep proper nouns', () {
    expect(SpeciesGuide.of('turtle').nameInSentence, 'green turtle');
    expect(SpeciesGuide.of('orangutan').nameInSentence, 'Bornean orangutan');
  });

  // Fails until the illustrator's SVGs land in assets/images/.
  test('every referenced art file exists', () {
    final paths = {
      for (final id in speciesIds) petAssetFor(id),
      for (final f in Food.values) f.asset,
      for (final t in Trash.values) t.asset,
      for (final g in [...SpeciesGuide.all, SpeciesGuide.of('coral')]) ...g.assets,
    };
    final missing = paths.where((p) => !File(p).existsSync()).toList()..sort();
    expect(missing, isEmpty, reason: 'Missing art: ${missing.join(', ')}');
  });
}
