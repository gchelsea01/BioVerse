import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../models/conservation.dart';
import '../../models/gamification.dart';
import '../theme/app_colors.dart';

/// Species (ids from `/pets/species`) that have their own mascot at
/// `assets/images/pet_<id>.svg`.
const petMascots = {
  'turtle',
  'clownfish',
  'manta_ray',
  'crab',
  'seahorse',
  'hornbill',
  'deer',
  'orangutan',
  'sun_bear',
};

/// Mascot artwork for a pet species. Legacy ecosystem ids (`coral`,
/// `mangrove`, `tree`) and unknown species use the ecosystem mascot.
String petAssetFor(String species) =>
    petMascots.contains(species) ? 'assets/images/pet_$species.svg' : _ecosystemAsset(species);

String _ecosystemAsset(String species) => switch (PetSpecies.ecosystemFor(species)) {
  Ecosystem.tree => 'assets/images/pet_tree.svg',
  Ecosystem.mangrove => 'assets/images/pet_coral_green.svg',
  Ecosystem.coral => 'assets/images/pet_coral_blue.svg',
};

/// Shows the pet mascot. Younger stages are drawn smaller with distinct stage
/// rings/badges, and a pet that needs care is faded with a care indicator.
class PetArt extends StatelessWidget {
  const PetArt({super.key, required this.species, this.stage = GrowthStage.adult, this.health = 100, this.size = 160});

  final String species;
  final GrowthStage stage;
  final int health;
  final double size;

  static const _stageScale = [0.62, 0.76, 0.9, 1.0];

  static Color _stageRingColor(GrowthStage stage) => switch (stage) {
    GrowthStage.hatchling => AppColors.mintStrong,
    GrowthStage.juvenile => AppColors.accent,
    GrowthStage.adult => AppColors.primary,
    GrowthStage.elder => AppColors.coin,
  };

  @override
  Widget build(BuildContext context) {
    final needsCare = health < 40;
    final showBadge = size >= 110;
    final ringColor = _stageRingColor(stage);

    // Falls back to the ecosystem mascot if a species' art fails to load.
    Widget art = SvgPicture.asset(
      petAssetFor(species),
      fit: BoxFit.contain,
      errorBuilder: (_, _, _) => SvgPicture.asset(_ecosystemAsset(species), fit: BoxFit.contain),
    );
    if (needsCare) {
      art = Opacity(opacity: 0.55, child: art);
    }

    return SizedBox.square(
      dimension: size,
      child: Stack(
        alignment: Alignment.center,
        children: [
          Container(
            width: size * 0.88,
            height: size * 0.88,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  ringColor.withValues(alpha: stage == GrowthStage.elder ? 0.22 : 0.14),
                  ringColor.withValues(alpha: 0.0),
                ],
              ),
              border: stage.index >= GrowthStage.adult.index
                  ? Border.all(
                      color: ringColor.withValues(alpha: stage == GrowthStage.elder ? 0.55 : 0.28),
                      width: stage == GrowthStage.elder ? 2.2 : 1.4,
                    )
                  : null,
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
          if (showBadge)
            Positioned(
              top: 4,
              left: 4,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  color: AppColors.surface.withValues(alpha: 0.92),
                  borderRadius: BorderRadius.circular(999),
                  border: Border.all(color: ringColor.withValues(alpha: 0.6)),
                ),
                child: Text(
                  stage.label,
                  style: TextStyle(
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                    color: stage == GrowthStage.elder ? AppColors.warning : AppColors.navy,
                  ),
                ),
              ),
            ),
          if (needsCare)
            Positioned(
              top: 4,
              right: 4,
              child: Tooltip(
                message: 'Needs care',
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                  decoration: BoxDecoration(
                    color: AppColors.warningBg,
                    borderRadius: BorderRadius.circular(999),
                    border: Border.all(color: AppColors.warning.withValues(alpha: 0.5)),
                  ),
                  child: const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.water_drop_outlined, size: 12, color: AppColors.warning),
                      SizedBox(width: 3),
                      Text(
                        'Care',
                        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: AppColors.warning),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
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
      Ecosystem.coral => AppColors.petGradient, // Figma "Ver Coral Pet" card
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
      child: Stack(
        children: [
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
        ],
      ),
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
