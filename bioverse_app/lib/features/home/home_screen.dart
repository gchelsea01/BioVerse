import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/spacing.dart';
import '../../core/utils/format.dart';
import '../../core/widgets/async_view.dart';
import '../../core/widgets/badges.dart';
import '../../core/widgets/brand.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/pet_art.dart';
import '../../models/conservation.dart';
import '../../models/gamification.dart';
import '../../models/json.dart';
import '../../models/user.dart';
import '../../state/services.dart';
import '../../state/session.dart';
import '../auth/verify_email_screen.dart';
import '../donation/donation_history_screen.dart';
import '../impact/news_screens.dart';
import '../missions/mission_tile.dart';
import '../missions/missions_screen.dart';
import '../profile/notifications_screen.dart';
import '../projects/project_card.dart';
import '../shell/shell_controller.dart';

/// Home: kept short on purpose (feedback: make it minimal and informative).
/// Order: your impact → your pet → one mission → projects → community.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  int _version = 0;

  Future<void> _refresh() async {
    final session = context.read<Session>();
    setState(() => _version++);
    await Future.wait([session.refreshUser(), session.refreshGame()]);
  }

  @override
  Widget build(BuildContext context) {
    final session = context.watch<Session>();
    final user = session.user;
    final t = Theme.of(context).textTheme;
    final services = context.read<Services>();
    final shell = context.read<ShellController>();

    return Scaffold(
      appBar: AppBar(
        title: const BrandMark(size: 24),
        actions: [
          PointsPill(points: session.points, onTap: () => shell.go(AppTab.pet)),
          const SizedBox(width: 6),
          StreakPill(days: session.streak.current, onTap: () => shell.go(AppTab.pet)),
          IconButton(
            tooltip: 'Notifications',
            icon: const Icon(Icons.notifications_none_rounded),
            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _refresh,
        child: ListView(
          padding: Insets.page,
          children: [
            Text('Hi, ${user?.firstName ?? 'Guardian'}', style: t.headlineSmall),
            Text(
              'Here is the nature you are helping restore.',
              style: t.bodyMedium?.copyWith(color: AppColors.textMuted),
            ),
            if (user != null && !user.isEmailVerified) ...[
              const SizedBox(height: Gap.lg),
              _Banner(
                icon: Icons.mark_email_unread_rounded,
                text: 'Verify your email to secure your account.',
                action: 'Verify',
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const VerifyEmailScreen())),
              ),
            ],
            const SizedBox(height: Gap.xl),
            _ImpactCard(key: ValueKey('impact$_version'), services: services),
            const SizedBox(height: Gap.lg),
            _PetCard(pet: session.pet, loaded: session.petLoaded, onOpen: () => shell.go(AppTab.pet)),
            SectionHeader(
              "Today's eco mission",
              actionLabel: 'All missions',
              onAction: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const MissionsScreen())),
            ),
            AsyncView<Paged<EcoMission>>(
              key: ValueKey('missions$_version'),
              load: () => services.game.missions(),
              isEmpty: (p) => p.items.isEmpty,
              empty: const Panel(child: Text('No missions right now. Check back tomorrow!')),
              builder: (_, page, _) => MissionTile(mission: page.items.first),
            ),
            SectionHeader('Support a project', actionLabel: 'See all', onAction: () => shell.go(AppTab.donate)),
            AsyncView<Paged<Project>>(
              key: ValueKey('projects$_version'),
              load: () => services.conservation.projects(status: 'open_for_donation', limit: 5),
              isEmpty: (p) => p.items.isEmpty,
              empty: const Panel(child: Text('No open projects right now.')),
              builder: (_, page, _) => SizedBox(
                height: 262,
                child: ListView.separated(
                  scrollDirection: Axis.horizontal,
                  itemCount: page.items.length,
                  separatorBuilder: (_, _) => const SizedBox(width: Gap.md),
                  itemBuilder: (_, i) => ProjectMiniCard(project: page.items[i]),
                ),
              ),
            ),
            const SectionHeader('Community impact'),
            AsyncView<ImpactSummary>(
              key: ValueKey('community$_version'),
              load: () => services.conservation.impact(),
              builder: (_, s, _) => Row(
                children: [
                  Expanded(
                    child: _StatBox(
                      icon: Icons.water_rounded,
                      color: AppColors.coral,
                      value: Fmt.compact(s.corals),
                      label: 'Corals adopted',
                    ),
                  ),
                  const SizedBox(width: Gap.sm),
                  Expanded(
                    child: _StatBox(
                      icon: Icons.park_rounded,
                      color: AppColors.tree,
                      value: Fmt.compact(s.trees),
                      label: 'Trees planted',
                    ),
                  ),
                  const SizedBox(width: Gap.sm),
                  Expanded(
                    child: _StatBox(
                      icon: Icons.groups_rounded,
                      color: AppColors.primary,
                      value: Fmt.compact(s.guardians),
                      label: 'Guardians',
                    ),
                  ),
                ],
              ),
            ),
            AsyncView<Paged<NewsArticle>>(
              key: ValueKey('news$_version'),
              load: () => services.conservation.news(),
              loading: const SizedBox(),
              isEmpty: (p) => p.items.isEmpty,
              empty: const SizedBox(),
              builder: (context, page, _) => Column(
                children: [
                  SectionHeader(
                    'Impact stories',
                    actionLabel: 'See all',
                    onAction: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NewsListScreen())),
                  ),
                  for (final a in page.items.take(2)) ...[NewsTile(article: a), const SizedBox(height: Gap.sm)],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Banner extends StatelessWidget {
  const _Banner({required this.icon, required this.text, required this.action, required this.onTap});
  final IconData icon;
  final String text;
  final String action;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(12, 4, 4, 4),
      decoration: BoxDecoration(color: AppColors.warningBg, borderRadius: BorderRadius.circular(12)),
      child: Row(
        children: [
          Icon(icon, color: AppColors.warning),
          const SizedBox(width: 8),
          Expanded(child: Text(text)),
          TextButton(onPressed: onTap, child: Text(action)),
        ],
      ),
    );
  }
}

class _ImpactCard extends StatelessWidget {
  const _ImpactCard({super.key, required this.services});
  final Services services;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final currency = context.select<Session, String>((s) => s.user?.currency ?? 'IDR');
    return AsyncView<(UserStats, Paged<AdoptedUnit>)>(
      load: () async {
        final r = await Future.wait<Object>([services.user.stats(), services.conservation.myUnits()]);
        return (r[0] as UserStats, r[1] as Paged<AdoptedUnit>);
      },
      loading: const Panel(
        child: SizedBox(height: 120, child: Center(child: CircularProgressIndicator())),
      ),
      builder: (context, data, _) {
        final (stats, units) = data;
        int count(Ecosystem e) => units.items.where((u) => u.ecosystem == e).fold(0, (n, u) => n + u.quantity);
        return Panel(
          color: AppColors.mint,
          padding: const EdgeInsets.fromLTRB(Gap.lg, Gap.sm, Gap.lg, Gap.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Text('Your contribution', style: t.titleMedium?.copyWith(color: AppColors.navy)),
                  ),
                  TextButton(
                    style: TextButton.styleFrom(
                      padding: const EdgeInsets.only(left: Gap.sm),
                      minimumSize: const Size(0, 40),
                    ),
                    onPressed: () =>
                        Navigator.push(context, MaterialPageRoute(builder: (_) => const DonationHistoryScreen())),
                    child: const Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [Text('Growth reports'), Icon(Icons.chevron_right_rounded, size: 20)],
                    ),
                  ),
                ],
              ),
              Text(
                Fmt.money(stats.totalIn(currency), currency),
                style: t.headlineMedium?.copyWith(fontWeight: FontWeight.w800, color: AppColors.navy),
              ),
              const SizedBox(height: Gap.xs),
              Text(
                '${Fmt.number(stats.unitsAdopted)} units adopted, ${stats.missionsCompleted} missions done',
                style: t.bodySmall?.copyWith(color: AppColors.textMuted),
              ),
              const SizedBox(height: Gap.lg),
              Row(
                children: [
                  for (final e in Ecosystem.values) ...[
                    Expanded(
                      child: _EcoCount(ecosystem: e, count: count(e)),
                    ),
                    if (e != Ecosystem.values.last) const SizedBox(width: Gap.sm),
                  ],
                ],
              ),
            ],
          ),
        );
      },
    );
  }
}

class _PetCard extends StatelessWidget {
  const _PetCard({required this.pet, required this.loaded, required this.onOpen});
  final VirtualPet? pet;
  final bool loaded;
  final VoidCallback onOpen;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final p = pet;
    if (!loaded) return const SizedBox(height: 8);
    return HabitatBackground(
      ecosystem: p?.ecosystem ?? Ecosystem.coral,
      child: Padding(
        padding: const EdgeInsets.all(Gap.lg),
        child: Row(
          children: [
            PetArt(
              species: p?.species ?? 'coral',
              stage: p?.stage ?? GrowthStage.juvenile,
              health: p?.health ?? 100,
              size: 104,
            ),
            const SizedBox(width: Gap.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(p?.name ?? 'Adopt an eco buddy', style: t.titleLarge),
                  const SizedBox(height: Gap.xs),
                  if (p != null) ...[
                    Text(
                      'Level ${p.level} ${p.stage.label.toLowerCase()}, feeling ${p.mood.toLowerCase()}',
                      style: t.bodySmall,
                    ),
                    const SizedBox(height: Gap.sm),
                    Row(
                      children: [
                        Text('Health', style: t.labelSmall?.copyWith(color: AppColors.textMuted)),
                        const SizedBox(width: Gap.sm),
                        Expanded(
                          child: Progress(
                            p.health / 100,
                            height: 6,
                            color: p.health >= 40 ? AppColors.success : AppColors.danger,
                          ),
                        ),
                      ],
                    ),
                  ] else
                    Text('It grows as you complete eco missions.', style: t.bodySmall),
                  const SizedBox(height: Gap.md),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      backgroundColor: AppColors.navy,
                      minimumSize: const Size.fromHeight(42),
                    ),
                    onPressed: onOpen,
                    child: Text(p == null ? 'Adopt now' : 'Care for ${p.name}'),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StatBox extends StatelessWidget {
  const _StatBox({required this.icon, required this.color, required this.value, required this.label});
  final IconData icon;
  final Color color;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Panel(
      padding: const EdgeInsets.all(Gap.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color),
          const SizedBox(height: Gap.sm),
          Text(value, style: t.titleLarge?.copyWith(fontWeight: FontWeight.w800)),
          Text(label, style: t.labelSmall?.copyWith(color: AppColors.textMuted)),
        ],
      ),
    );
  }
}

/// Compact counter (icon, number, label stacked) so long labels like
/// "Mangrove" never wrap on narrow phones.
class _EcoCount extends StatelessWidget {
  const _EcoCount({required this.ecosystem, required this.count});
  final Ecosystem ecosystem;
  final int count;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: Gap.md, horizontal: Gap.xs),
      decoration: BoxDecoration(
        color: AppColors.surface,
        border: Border.all(color: AppColors.border),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Column(
        children: [
          Icon(ecosystem.icon, color: ecosystem.color, size: 22),
          const SizedBox(height: 4),
          Text('$count', style: t.titleMedium?.copyWith(fontWeight: FontWeight.w800)),
          Text(
            ecosystem.label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: t.labelSmall?.copyWith(color: AppColors.textMuted),
          ),
        ],
      ),
    );
  }
}
