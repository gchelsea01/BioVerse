import 'package:bioverse_app/core/config/env.dart';
import 'package:bioverse_app/core/theme/app_theme.dart';
import 'package:bioverse_app/core/utils/format.dart';
import 'package:bioverse_app/core/widgets/net_image.dart';
import 'package:bioverse_app/core/widgets/pet_art.dart';
import 'package:bioverse_app/features/auth/auth_widgets.dart';
import 'package:bioverse_app/features/auth/login_screen.dart';
import 'package:bioverse_app/features/profile/profile_screen.dart';
import 'package:bioverse_app/models/conservation.dart';
import 'package:bioverse_app/models/gamification.dart';
import 'package:bioverse_app/models/user.dart';
import 'package:bioverse_app/state/services.dart';
import 'package:bioverse_app/state/session.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:provider/provider.dart';

void main() {
  test('project parses API decimals and computes progress', () {
    final p = Project.fromJson({
      'id': '1',
      'title': 'Reef',
      'category': 'mangrove',
      'price_per_unit_money': '3.20',
      'target_units': 1500,
      'funded_units_count': 420,
      'status': 'open_for_donation',
    });
    expect(p.ecosystem, Ecosystem.mangrove);
    expect(p.pricePerUnit, 3.2);
    expect(p.progress, closeTo(0.28, 0.001));
    expect(p.isOpen, isTrue);
    expect(p.ecosystem.donationType, 'mangrove_planting');
  });

  test('missing fields do not throw', () {
    final pet = VirtualPet.fromJson({});
    expect(pet.stage, GrowthStage.hatchling);
    expect(pet.health, 100);
  });

  test('money formatting', () {
    expect(Fmt.money(32000, 'IDR'), contains('32.000'));
    expect(Fmt.money(3.2, 'USD'), '\$3.20');
  });

  testWidgets('pet mascot renders for every ecosystem', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        home: const Scaffold(
          body: PetArt(species: 'tree', stage: GrowthStage.adult),
        ),
      ),
    );
    await tester.pump();
    expect(find.byType(PetArt), findsOneWidget);
  });

  test('unsplash images are requested at display size', () {
    expect(sizedImageUrl('https://images.unsplash.com/photo-1', 800), contains('w=800'));
    expect(sizedImageUrl('https://example.com/a.jpg', 800), 'https://example.com/a.jpg');
    expect(sizedImageUrl('https://images.unsplash.com/photo-1?w=300', 800), contains('w=300'));
  });

  testWidgets('NetImage accepts an infinite width without throwing', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Column(
            children: [NetImage('https://images.unsplash.com/photo-1', height: 100, width: double.infinity)],
          ),
        ),
      ),
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('PetArt renders stage badges and low-health care indicator', (tester) async {
    for (final stage in GrowthStage.values) {
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.light(),
          home: Scaffold(
            body: PetArt(species: 'coral', stage: stage, health: 25),
          ),
        ),
      );
      await tester.pump();
      expect(find.text(stage.label), findsOneWidget);
      expect(find.text('Care'), findsOneWidget);
    }
  });

  testWidgets('LoginScreen hides Google sign-in when the build has no client id', (tester) async {
    final session = Session(Services.create());
    await tester.pumpWidget(
      ChangeNotifierProvider<Session>.value(
        value: session,
        child: MaterialApp(theme: AppTheme.light(), home: const LoginScreen()),
      ),
    );
    await tester.pump();
    expect(find.text('Log in'), findsOneWidget);
    expect(find.text('Continue with Google'), findsNothing);
  });

  testWidgets('Google sign-in button shows once a client id is configured', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light(),
        home: const Scaffold(body: GoogleAuthSection(serverClientId: 'test-web-client-id')),
      ),
    );
    expect(find.text('Continue with Google'), findsOneWidget);
  });

  testWidgets('ProfileScreen exposes beta feedback and UU PDP account deletion', (tester) async {
    final session = Session(Services.create());
    session.setUser(
      const UserProfile(
        id: 'u-beta-1',
        email: 'beta@bioverse.id',
        fullName: 'Beta Tester',
        currency: 'IDR',
        points: 120,
      ),
    );
    await tester.pumpWidget(
      MultiProvider(
        providers: [
          Provider<Services>.value(value: session.services),
          ChangeNotifierProvider<Session>.value(value: session),
        ],
        child: MaterialApp(theme: AppTheme.light(), home: const ProfileScreen()),
      ),
    );
    await tester.pump();

    final betaBtn = find.text('Beta feedback & bug report');
    expect(betaBtn, findsOneWidget);
    await tester.ensureVisible(betaBtn);
    await tester.pumpAndSettle();
    await tester.tap(betaBtn);
    await tester.pumpAndSettle();
    expect(find.textContaining('u-beta-1'), findsOneWidget);
    // Every beta bug report must carry the build it came from, or triage cannot
    // tell which version a tester hit.
    expect(find.textContaining(Env.appVersion), findsWidgets);
    expect(find.textContaining('Platform:'), findsOneWidget);
    await tester.tap(find.text('Close'));
    await tester.pumpAndSettle();

    // Testers read the build label off the profile footer when filing a report.
    final versionLabel = find.text('BioVerse beta ${Env.appVersion}', skipOffstage: false);
    expect(versionLabel, findsOneWidget);
    await tester.ensureVisible(versionLabel);
    await tester.pumpAndSettle();

    final deleteBtn = find.text('Delete account');
    expect(deleteBtn, findsOneWidget);
    await tester.ensureVisible(deleteBtn);
    await tester.pumpAndSettle();
    await tester.tap(deleteBtn);
    await tester.pumpAndSettle();
    expect(find.text('Delete account permanently?'), findsOneWidget);
  });
}
