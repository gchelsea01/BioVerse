import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../models/conservation.dart';
import '../../models/gamification.dart';
import '../theme/app_colors.dart';

/// Reef species that use the pink coral mascot; other ocean species use blue.
const _pinkSpecies = {'clownfish', 'seahorse'};

/// Mascot artwork (from the design team) for a pet species.
String petAssetFor(String species) {
  final eco = PetSpecies.ecosystemFor(species);
  return switch (eco) {
    Ecosystem.tree => 'assets/images/pet_tree.svg',
    Ecosystem.mangrove => 'assets/images/pet_coral_green.svg',
    Ecosystem.coral => _pinkSpecies.contains(species) ? 'assets/images/pet_coral_pink.svg' : 'assets/images/pet_coral_blue.svg',
  };
}

enum PetMood { happy, sleepy, sad }

PetMood petMoodForHealth(int health) {
  if (health < 40) return PetMood.sad;
  if (health < 75) return PetMood.sleepy;
  return PetMood.happy;
}

/// Shows the pet mascot with visual growth-stage cues (hatchling -> elder)
/// and mood/expression indicators (happy, sleepy, sad) so the user can read
/// their pet's growth and care state at a glance.
class PetArt extends StatelessWidget {
  const PetArt({super.key, required this.species, this.stage = GrowthStage.adult, this.health = 100, this.size = 160});

  final String species;
  final GrowthStage stage;
  final int health;
  final double size;

  static const _stageScale = [0.62, 0.76, 0.9, 1.0];

  @override
  Widget build(BuildContext context) {
    final mood = petMoodForHealth(health);
    Widget art = SvgPicture.asset(petAssetFor(species), fit: BoxFit.contain);
    if (mood == PetMood.sad) {
      art = Opacity(opacity: 0.6, child: art);
    } else if (mood == PetMood.sleepy) {
      art = Opacity(opacity: 0.85, child: art);
    }

    final showMoodBadge = size >= 72;

    return SizedBox.square(
      dimension: size,
      child: Stack(
        alignment: Alignment.bottomCenter,
        clipBehavior: Clip.none,
        children: [
          if (stage == GrowthStage.elder || stage == GrowthStage.juvenile)
            Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: stage == GrowthStage.elder
                        ? [const Color(0x40FFD166), const Color(0x00FFD166)]
                        : [const Color(0x2E75E2E0), const Color(0x0075E2E0)],
                  ),
                ),
              ),
            ),
          Align(
            alignment: Alignment.bottomCenter,
            child: FractionallySizedBox(
              widthFactor: _stageScale[stage.index],
              heightFactor: _stageScale[stage.index],
              child: art,
            ),
          ),
          if (showMoodBadge && stage == GrowthStage.elder)
            Positioned(
              top: 2,
              child: Icon(Icons.auto_awesome_rounded, size: size * 0.16, color: const Color(0xFFE09F3E)),
            )
          else if (showMoodBadge && stage == GrowthStage.hatchling)
            Positioned(
              top: size * 0.14,
              left: size * 0.16,
              child: Icon(Icons.spa_rounded, size: size * 0.15, color: AppColors.primary),
            ),
          if (showMoodBadge && mood == PetMood.sad)
            Positioned(
              top: 4,
              right: 4,
              child: _MoodPill(
                icon: Icons.water_drop_rounded,
                label: 'Needs care',
                bg: const Color(0xFFFFF1F2),
                fg: const Color(0xFFBE123C),
              ),
            )
          else if (showMoodBadge && mood == PetMood.sleepy)
            Positioned(
              top: 4,
              right: 4,
              child: _MoodPill(
                icon: Icons.bedtime_rounded,
                label: 'Zzz',
                bg: const Color(0xFFEFF6FF),
                fg: const Color(0xFF1D4ED8),
              ),
            ),
        ],
      ),
    );
  }
}

class _MoodPill extends StatelessWidget {
  const _MoodPill({required this.icon, required this.label, required this.bg, required this.fg});
  final IconData icon;
  final String label;
  final Color bg;
  final Color fg;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(99),
        border: Border.all(color: fg.withValues(alpha: 0.25)),
      ),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Icon(icon, size: 12, color: fg),
        const SizedBox(width: 3),
        Text(label, style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: fg)),
      ]),
    );
  }
}

/// Habitat backdrop for the pet card, decorated with the design team's
/// props: bubbles, starfish and shell on the reef; bush and bubbles in the
/// mangrove; bush and sunflower in the forest.
class HabitatBackground extends StatelessWidget {
  const HabitatBackground({super.key, required this.ecosystem, required this.child});
  final Ecosystem ecosystem;
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final colors = switch (ecosystem) {
      Ecosystem.coral => AppColors.petGradient,
      Ecosystem.mangrove => [const Color(0xFFDAF4F1), const Color(0xFFC4E5D2)],
      Ecosystem.tree => [const Color(0xFFE9F6E4), const Color(0xFFCDE7C1)],
    };
    final props = switch (ecosystem) {
      Ecosystem.coral => [
          _Prop('deco_bubble_shadow', left: 14, top: 12, size: 26),
          _Prop('deco_bubble', right: 22, top: 30, size: 18),
          _Prop('deco_starfish', left: 10, bottom: 6, size: 42),
          _Prop('deco_shell', right: 12, bottom: 6, size: 36),
        ],
      Ecosystem.mangrove => [
          _Prop('deco_bubble', right: 20, top: 14, size: 20),
          _Prop('deco_bush', left: 6, bottom: 4, size: 52),
          _Prop('deco_shell', right: 14, bottom: 6, size: 30),
        ],
      Ecosystem.tree => [
          _Prop('deco_sunflower', right: 16, top: 14, size: 30),
          _Prop('deco_bush', left: 6, bottom: 4, size: 56),
          _Prop('deco_bush', right: 8, bottom: 4, size: 44),
        ],
    };
    return ClipRRect(
      borderRadius: BorderRadius.circular(10),
      child: Stack(children: [
        Positioned.fill(
          child: DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: colors),
            ),
          ),
        ),
        for (final p in props)
          Positioned(
            left: p.left,
            right: p.right,
            top: p.top,
            bottom: p.bottom,
            child: SvgPicture.asset('assets/images/${p.name}.svg', width: p.size, height: p.size),
          ),
        child,
      ]),
    );
  }
}

class _Prop {
  const _Prop(this.name, {this.left, this.right, this.top, this.bottom, required this.size});
  final String name;
  final double? left;
  final double? right;
  final double? top;
  final double? bottom;
  final double size;
}
