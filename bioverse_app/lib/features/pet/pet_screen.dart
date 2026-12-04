import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/spacing.dart';
import '../../core/widgets/async_view.dart';
import '../../core/widgets/badges.dart';
import '../../core/widgets/common.dart';
import '../../models/gamification.dart';
import '../../models/json.dart';
import '../../state/services.dart';
import '../../state/session.dart';
import '../missions/mission_tile.dart';
import '../missions/missions_screen.dart';
import 'adopt_pet_view.dart';
import 'field_guide_card.dart';
import 'pet_care.dart';
import 'pet_needs.dart';
import 'shop_screen.dart';
import 'species_guide.dart';

/// Pet tab: care for the pet in its habitat, watch it grow, and learn about
/// the real animal it stands for.
class PetScreen extends StatelessWidget {
  const PetScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final session = context.watch<Session>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('My pet'),
        actions: [
          PointsPill(points: session.points),
          const SizedBox(width: 6),
          StreakPill(days: session.streak.current),
          IconButton(
            tooltip: 'Pet shop',
            icon: const Icon(Icons.storefront_rounded),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ShopScreen())),
          ),
        ],
      ),
      body: !session.petLoaded
          ? const Center(child: CircularProgressIndicator())
          : session.pet == null
          ? const AdoptPetView()
          : RefreshIndicator(
              onRefresh: session.refreshGame,
              child: _PetBody(pet: session.pet!, streak: session.streak),
            ),
    );
  }
}

class _PetBody extends StatelessWidget {
  const _PetBody({required this.pet, required this.streak});
  final VirtualPet pet;
  final Streak streak;

  Future<void> _care(BuildContext context, CareAction action) async {
    final session = context.read<Session>();
    final updated = await context.read<Services>().game.interact(pet, action.name);
    session.setPet(updated);
    session.refreshStreak();
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final guide = SpeciesGuide.of(pet.species);
    return ListView(
      padding: Insets.page,
      children: [
        PetCareCard(pet: pet, onCare: (action) => _care(context, action)),
        const SizedBox(height: Gap.lg),
        _GrowthPanel(pet: pet),
        SectionHeader('Meet the ${guide.nameInSentence}'),
        FieldGuideCard(guide: guide, species: pet.species),
        const SizedBox(height: Gap.lg),
        const _HowItGrows(),
        const SizedBox(height: Gap.lg),
        _StreakCard(streak: streak),
        SectionHeader(
          'Eco missions',
          actionLabel: 'See all',
          onAction: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const MissionsScreen())),
        ),
        Text(
          'Biggest XP boost. Do a real eco action and upload a photo.',
          style: t.bodySmall?.copyWith(color: AppColors.textMuted),
        ),
        const SizedBox(height: Gap.sm),
        AsyncView<Paged<EcoMission>>(
          load: () => context.read<Services>().game.missions(),
          isEmpty: (p) => p.items.isEmpty,
          empty: const Panel(child: Text('No missions available right now.')),
          builder: (context, page, _) => Column(
            children: [
              for (final m in page.items.take(3)) ...[MissionTile(mission: m), const SizedBox(height: Gap.sm)],
            ],
          ),
        ),
      ],
    );
  }
}

/// Server-side health and XP, plus the growth stage track.
class _GrowthPanel extends StatelessWidget {
  const _GrowthPanel({required this.pet});
  final VirtualPet pet;

  static Color _healthColor(int h) => h >= 70 ? AppColors.success : (h >= 40 ? AppColors.warning : AppColors.danger);

  @override
  Widget build(BuildContext context) {
    return Panel(
      child: Column(
        children: [
          _Meter(label: 'Health', value: pet.health / 100, trailing: '${pet.health}%', color: _healthColor(pet.health)),
          const SizedBox(height: Gap.md),
          _Meter(
            label: 'XP to level ${pet.level + 1}',
            value: pet.levelProgress,
            trailing: '${pet.xpToNextLevel} XP left',
            color: AppColors.primary,
          ),
          const SizedBox(height: Gap.lg),
          _StageTrack(stage: pet.stage),
        ],
      ),
    );
  }
}

class _Meter extends StatelessWidget {
  const _Meter({required this.label, required this.value, required this.trailing, required this.color});
  final String label;
  final double value;
  final String trailing;
  final Color color;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Column(
      children: [
        Row(
          children: [
            Text(label, style: t.labelLarge?.copyWith(fontWeight: FontWeight.w700)),
            const Spacer(),
            Text(trailing, style: t.labelMedium?.copyWith(color: AppColors.textMuted)),
          ],
        ),
        const SizedBox(height: 6),
        Progress(value, color: color, height: 10),
      ],
    );
  }
}

class _StageTrack extends StatelessWidget {
  const _StageTrack({required this.stage});
  final GrowthStage stage;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Row(
      children: [
        for (final s in GrowthStage.values)
          Expanded(
            child: Column(
              children: [
                Icon(
                  s.index < stage.index
                      ? Icons.check_circle_rounded
                      : (s == stage ? Icons.radio_button_checked_rounded : Icons.circle_outlined),
                  color: s.index <= stage.index ? AppColors.primary : AppColors.border,
                ),
                const SizedBox(height: 2),
                Text(
                  s.label,
                  style: t.labelSmall?.copyWith(
                    fontWeight: s == stage ? FontWeight.w800 : FontWeight.w500,
                    color: s == stage ? AppColors.navy : AppColors.textMuted,
                  ),
                ),
                Text(
                  'Level ${const [1, 5, 10, 20][s.index]}',
                  style: t.labelSmall?.copyWith(color: AppColors.textMuted, fontSize: 10),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _HowItGrows extends StatelessWidget {
  const _HowItGrows();

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    Widget row(IconData icon, String title, String body) => Padding(
      padding: const EdgeInsets.only(bottom: Gap.md),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 20, color: AppColors.primary),
          const SizedBox(width: Gap.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: t.titleSmall),
                Text(body, style: t.bodySmall?.copyWith(color: AppColors.textMuted)),
              ],
            ),
          ),
        ],
      ),
    );
    return Card(
      color: AppColors.mint,
      clipBehavior: Clip.antiAlias,
      child: ExpansionTile(
        shape: const Border(),
        collapsedShape: const Border(),
        leading: const Icon(Icons.spa_rounded, color: AppColors.primary),
        title: Text('How your pet grows', style: t.titleMedium),
        childrenPadding: const EdgeInsets.fromLTRB(Gap.lg, 0, Gap.lg, Gap.xs),
        children: [
          row(
            Icons.favorite_rounded,
            'Care for its real needs',
            'Give the right food, clear litter from its habitat, and spend calm time together. Each adds health and a little XP.',
          ),
          row(Icons.flag_rounded, 'Missions give the most XP', 'XP raises its level, and levels unlock growth stages.'),
          row(Icons.trending_up_rounded, 'Growth stages', 'Juvenile at level 5, adult at level 10, elder at level 20.'),
          row(
            Icons.local_fire_department_rounded,
            'Streaks',
            'Care for your pet or finish a mission each day to grow your streak.',
          ),
          row(Icons.storefront_rounded, 'Shop', 'Spend points on accessories, backgrounds and streak freezes.'),
        ],
      ),
    );
  }
}

class _StreakCard extends StatefulWidget {
  const _StreakCard({required this.streak});
  final Streak streak;

  @override
  State<_StreakCard> createState() => _StreakCardState();
}

class _StreakCardState extends State<_StreakCard> {
  bool _loading = false;

  Future<void> _freeze() async {
    setState(() => _loading = true);
    try {
      await context.read<Services>().game.useStreakFreeze();
      if (!mounted) return;
      await context.read<Session>().refreshStreak();
      if (mounted) showMessage(context, 'Streak freeze active. Your streak is safe for a day.');
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final s = widget.streak;
    return Panel(
      color: AppColors.streakBg,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.local_fire_department_rounded, color: AppColors.streak, size: 32),
              const SizedBox(width: Gap.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${s.current}-day streak', style: t.titleMedium),
                    Text(
                      s.activeToday
                          ? 'Done for today. Come back tomorrow!'
                          : 'Care for your pet or finish a mission today to keep it going.',
                      style: t.bodySmall,
                    ),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: Gap.md),
          Row(
            children: [
              Expanded(child: KeyValue('Longest', '${s.longest} days')),
              const SizedBox(width: Gap.lg),
              Expanded(child: KeyValue('Freezes', '${s.freezeCount}')),
            ],
          ),
          if (s.freezeActive)
            const StatusChip('Freeze active', tone: Tone.info)
          else if (s.freezeCount > 0)
            OutlinedButton.icon(
              onPressed: _loading ? null : _freeze,
              icon: const Icon(Icons.ac_unit_rounded),
              label: const Text('Use a streak freeze'),
            ),
        ],
      ),
    );
  }
}
