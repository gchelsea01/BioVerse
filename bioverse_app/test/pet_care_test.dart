import 'dart:math';

import 'package:bioverse_app/core/network/api_exception.dart';
import 'package:bioverse_app/core/theme/app_theme.dart';
import 'package:bioverse_app/features/pet/pet_care.dart';
import 'package:bioverse_app/features/pet/pet_needs.dart';
import 'package:bioverse_app/features/pet/species_guide.dart';
import 'package:bioverse_app/models/gamification.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

const _turtle = VirtualPet(
  id: 'p1',
  name: 'Reefy',
  species: 'turtle',
  coralType: 'Green turtle',
  stage: GrowthStage.juvenile,
  level: 3,
  xp: 450,
  health: 80,
  isPrimary: true,
);

void main() {
  final guide = SpeciesGuide.of('turtle');
  late List<CareAction> calls;

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    calls = [];
  });

  Future<void> pumpCard(WidgetTester tester, {Future<void> Function(CareAction)? onCare}) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        home: MediaQuery(
          data: const MediaQueryData(size: Size(360, 800), disableAnimations: true),
          child: Scaffold(
            body: SingleChildScrollView(
              child: PetCareCard(pet: _turtle, random: Random(7), onCare: onCare ?? (a) async => calls.add(a)),
            ),
          ),
        ),
      ),
    );
    await tester.pump(); // stored needs load
    await tester.pump();
  }

  /// Disposes the card so its decay timer is cancelled.
  Future<void> unmount(WidgetTester tester) => tester.pumpWidget(const SizedBox());

  Food trayFood(WidgetTester tester, bool Function(Food) where) =>
      Food.values.firstWhere((f) => where(f) && find.byKey(ValueKey('food-${f.id}')).evaluate().isNotEmpty);

  testWidgets('a wrong food shows its lesson and never calls the API', (tester) async {
    await pumpCard(tester);
    final wrong = trayFood(tester, (f) => guide.wrongFoods.containsKey(f));

    await tester.tap(find.byKey(ValueKey('food-${wrong.id}')));
    await tester.pump();
    await tester.tap(find.byKey(const ValueKey('pet-target')));
    await tester.pump();

    expect(find.text(guide.wrongFoods[wrong]!), findsOneWidget);
    expect(calls, isEmpty);
    await unmount(tester);
  });

  testWidgets('dragging a wrong food onto the pet also teaches, without an API call', (tester) async {
    await pumpCard(tester);
    final wrong = trayFood(tester, (f) => guide.wrongFoods.containsKey(f));

    await tester.drag(
      find.byKey(ValueKey('food-${wrong.id}')),
      tester.getCenter(find.byKey(const ValueKey('pet-target'))) -
          tester.getCenter(find.byKey(ValueKey('food-${wrong.id}'))),
    );
    await tester.pump();

    expect(find.text(guide.wrongFoods[wrong]!), findsOneWidget);
    expect(calls, isEmpty);
    await unmount(tester);
  });

  testWidgets('the right food shows a fact and sends feed', (tester) async {
    await pumpCard(tester);
    final right = trayFood(tester, guide.eats);

    await tester.tap(find.byKey(ValueKey('food-${right.id}')));
    await tester.pump();
    await tester.tap(find.byKey(const ValueKey('pet-target')));
    await tester.pump();

    expect(find.text(guide.foods[right]!), findsOneWidget);
    expect(calls, [CareAction.feed]);
    await unmount(tester);
  });

  testWidgets('a resting pet gets a friendly note, not an error', (tester) async {
    await pumpCard(
      tester,
      onCare: (a) async => throw ApiException('Pet is resting', statusCode: 429, code: 'PET_RESTING'),
    );
    final right = trayFood(tester, guide.eats);

    await tester.tap(find.byKey(ValueKey('food-${right.id}')));
    await tester.pump();
    await tester.tap(find.byKey(const ValueKey('pet-target')));
    await tester.pump();
    await tester.pump();

    expect(find.textContaining('Reefy needs a short rest'), findsOneWidget);
    expect(find.text('Pet is resting'), findsNothing);
    await unmount(tester);
  });

  testWidgets('patting the pet builds a bond, then sends play', (tester) async {
    await pumpCard(tester);
    await tester.tap(find.bySemanticsLabel(RegExp(r'^Play\.')));
    await tester.pump();

    for (var i = 0; i < 5; i++) {
      await tester.tap(find.byKey(const ValueKey('pet-target')));
      await tester.pump();
    }

    expect(calls, [CareAction.play]);
    expect(find.text('Reefy feels cared for'), findsOneWidget);
    await unmount(tester);
  });

  testWidgets('clearing all litter with taps sends clean', (tester) async {
    await pumpCard(tester);
    await tester.tap(find.bySemanticsLabel(RegExp(r'^Clean\.')));
    await tester.pump();

    for (final t in guide.trash.keys) {
      await tester.tap(find.byKey(ValueKey('trash-${t.id}')));
      await tester.pump();
      await tester.tap(find.byKey(const ValueKey('trash-bin')));
      await tester.pump();
    }

    expect(calls, [CareAction.clean]);
    expect(find.text('The habitat is clean'), findsOneWidget);
    await unmount(tester);
  });
}
