import 'package:flutter/material.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/spacing.dart';
import '../../core/widgets/badges.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/pet_art.dart';
import '../../models/gamification.dart';
import 'species_guide.dart';

extension IucnStatusTone on IucnStatus {
  Tone get tone => switch (this) {
    IucnStatus.notEvaluated => Tone.neutral,
    IucnStatus.leastConcern => Tone.success,
    IucnStatus.nearThreatened || IucnStatus.vulnerable => Tone.warning,
    IucnStatus.endangered || IucnStatus.criticallyEndangered => Tone.danger,
  };
}

/// IUCN Red List status chip, e.g. "Vulnerable".
class IucnChip extends StatelessWidget {
  const IucnChip(this.status, {super.key});
  final IucnStatus status;

  @override
  Widget build(BuildContext context) => Semantics(
    label: 'IUCN Red List: ${status.label}',
    excludeSemantics: true,
    child: StatusChip(status.label, tone: status.tone),
  );
}

/// What the real animal is, eats, faces, and how to help it.
class FieldGuideCard extends StatefulWidget {
  const FieldGuideCard({super.key, required this.guide, required this.species});
  final SpeciesGuide guide;

  /// The pet's species id, for the mascot.
  final String species;

  @override
  State<FieldGuideCard> createState() => _FieldGuideCardState();
}

class _FieldGuideCardState extends State<FieldGuideCard> {
  int _fact = 0;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final g = widget.guide;
    final muted = t.bodySmall?.copyWith(color: AppColors.textMuted, height: 1.4);

    Widget list(String title, List<String> items, IconData icon, Color color) => Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: Gap.md),
        Text(title, style: t.titleSmall),
        for (final item in items)
          Padding(
            padding: const EdgeInsets.only(top: Gap.xs + 2),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Icon(icon, size: 16, color: color),
                const SizedBox(width: Gap.sm),
                Expanded(child: Text(item, style: t.bodySmall?.copyWith(height: 1.4))),
              ],
            ),
          ),
      ],
    );

    return Panel(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 56,
                height: 56,
                decoration: BoxDecoration(color: AppColors.mint, borderRadius: BorderRadius.circular(10)),
                alignment: Alignment.center,
                child: PetArt(species: widget.species, stage: GrowthStage.adult, size: 52),
              ),
              const SizedBox(width: Gap.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(g.name, style: t.titleMedium?.copyWith(color: AppColors.navy)),
                    Text(g.latinName, style: muted?.copyWith(fontStyle: FontStyle.italic)),
                    if (g.status != null) ...[const SizedBox(height: Gap.xs), IucnChip(g.status!)],
                  ],
                ),
              ),
            ],
          ),
          if (g.statusNote != null) ...[const SizedBox(height: Gap.sm), Text(g.statusNote!, style: muted)],
          const SizedBox(height: Gap.sm),
          _Fact(icon: Icons.place_outlined, label: 'Habitat', text: g.habitat),
          _Fact(icon: Icons.restaurant_outlined, label: 'Diet', text: g.diet),
          _Fact(icon: Icons.schedule_rounded, label: 'Meals', text: g.mealHabit),
          list('Threats', g.threats, Icons.warning_amber_rounded, AppColors.warning),
          list('How you can help', g.help, Icons.check_circle_rounded, AppColors.success),
          const SizedBox(height: Gap.md),
          Container(
            padding: const EdgeInsets.fromLTRB(Gap.md, Gap.md, Gap.md, Gap.xs),
            decoration: BoxDecoration(color: AppColors.mint, borderRadius: BorderRadius.circular(12)),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Icon(Icons.lightbulb_outline_rounded, size: 18, color: AppColors.primary),
                    const SizedBox(width: Gap.sm),
                    Text('Did you know?', style: t.titleSmall?.copyWith(color: AppColors.navy)),
                  ],
                ),
                const SizedBox(height: Gap.xs),
                Text(g.funFacts[_fact % g.funFacts.length], style: t.bodySmall?.copyWith(height: 1.4)),
                if (g.funFacts.length > 1)
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton(onPressed: () => setState(() => _fact++), child: const Text('Next fact')),
                  )
                else
                  const SizedBox(height: Gap.sm),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Fact extends StatelessWidget {
  const _Fact({required this.icon, required this.label, required this.text});
  final IconData icon;
  final String label;
  final String text;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Padding(
      padding: const EdgeInsets.only(top: Gap.sm),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: AppColors.primary),
          const SizedBox(width: Gap.sm),
          Expanded(
            child: Text.rich(
              TextSpan(
                children: [
                  TextSpan(
                    text: '$label: ',
                    style: const TextStyle(fontWeight: FontWeight.w700),
                  ),
                  TextSpan(text: text),
                ],
              ),
              style: t.bodySmall?.copyWith(height: 1.4),
            ),
          ),
        ],
      ),
    );
  }
}
