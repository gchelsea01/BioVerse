import 'package:bioverse_app/core/theme/app_theme.dart';
import 'package:bioverse_app/features/pet/field_guide_card.dart';
import 'package:bioverse_app/features/pet/species_guide.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('field guide renders every species on a small phone without overflow', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    for (final g in SpeciesGuide.all) {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.light(),
          home: Scaffold(
            body: ListView(
              padding: const EdgeInsets.all(20),
              children: [FieldGuideCard(key: ValueKey(g.id), guide: g, species: g.id)],
            ),
          ),
        ),
      );
      await tester.pump();
      expect(tester.takeException(), isNull, reason: g.id);
      expect(find.text(g.name), findsOneWidget);
      expect(find.text(g.status!.label), findsOneWidget);
      await tester.ensureVisible(find.text('Next fact'));
      await tester.pump();
      await tester.tap(find.text('Next fact'));
      await tester.pump();
      expect(find.text(g.funFacts[1]), findsOneWidget);
    }
  });
}
