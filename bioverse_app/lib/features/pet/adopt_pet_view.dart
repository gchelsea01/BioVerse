import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/spacing.dart';
import '../../core/widgets/async_view.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/pet_art.dart';
import '../../models/conservation.dart';
import '../../models/gamification.dart';
import '../../state/services.dart';
import '../../state/session.dart';
import 'field_guide_card.dart';
import 'species_guide.dart';

/// Shown on the Pet tab when the user has no pet yet. Species come from
/// `/pets/species`, grouped by the ecosystem they belong to.
class AdoptPetView extends StatelessWidget {
  const AdoptPetView({super.key});

  @override
  Widget build(BuildContext context) {
    return AsyncView<List<PetSpecies>>(
      load: () => context.read<Services>().game.species(),
      isEmpty: (l) => l.isEmpty,
      empty: const EmptyState(title: 'No companions available yet', icon: Icons.pets_outlined),
      builder: (context, species, _) => _AdoptForm(species: species),
    );
  }
}

class _AdoptForm extends StatefulWidget {
  const _AdoptForm({required this.species});
  final List<PetSpecies> species;

  @override
  State<_AdoptForm> createState() => _AdoptFormState();
}

class _AdoptFormState extends State<_AdoptForm> {
  late PetSpecies _choice = widget.species.first;
  Ecosystem? _filter;
  final _name = TextEditingController(text: 'Buddy');
  bool _loading = false;

  @override
  void dispose() {
    _name.dispose();
    super.dispose();
  }

  Future<void> _adopt() async {
    if (_name.text.trim().isEmpty) {
      showMessage(context, 'Give your buddy a name first.');
      return;
    }
    setState(() => _loading = true);
    try {
      final pet = await context.read<Services>().game.createPet(
        name: _name.text,
        species: _choice.id,
        displayName: _choice.name,
      );
      if (mounted) context.read<Session>().setPet(pet);
    } catch (e) {
      if (mounted) showError(context, e);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final shown = widget.species.where((s) => _filter == null || s.ecosystem == _filter).toList();
    final guide = SpeciesGuide.find(_choice.id);
    return ListView(
      padding: Insets.page,
      children: [
        Text('Adopt your eco buddy', style: t.headlineSmall),
        const SizedBox(height: Gap.xs),
        Text(
          'Pick a real animal to care for. You will learn what it eats, where it lives, and how to protect it.',
          style: t.bodyMedium?.copyWith(color: AppColors.textMuted),
        ),
        const SizedBox(height: Gap.lg),
        HabitatBackground(
          ecosystem: _choice.ecosystem,
          child: SizedBox(
            height: 200,
            child: Center(
              child: PetArt(species: _choice.id, stage: GrowthStage.juvenile, size: 170),
            ),
          ),
        ),
        if (guide != null) ...[const SizedBox(height: Gap.md), _ChoiceFacts(guide: guide)],
        SectionHeader('Choose a companion'),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: [
              for (final e in <Ecosystem?>[null, ...Ecosystem.values])
                Padding(
                  padding: const EdgeInsets.only(right: Gap.sm),
                  child: ChoiceChip(
                    selected: _filter == e,
                    onSelected: (_) => setState(() => _filter = e),
                    label: Text(_filterLabel(e)),
                    labelStyle: TextStyle(
                      color: _filter == e ? Colors.white : AppColors.navy,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: Gap.md),
        for (final s in shown) ...[
          _SpeciesTile(species: s, selected: s == _choice, onTap: () => setState(() => _choice = s)),
          const SizedBox(height: Gap.sm),
        ],
        const SizedBox(height: Gap.sm),
        TextField(
          controller: _name,
          decoration: const InputDecoration(labelText: 'Name your buddy'),
        ),
        const SizedBox(height: Gap.lg),
        LoadingButton(label: 'Adopt ${_choice.name}', loading: _loading, onPressed: _adopt, icon: Icons.pets_rounded),
      ],
    );
  }

  static String _filterLabel(Ecosystem? e) => switch (e) {
    null => 'All',
    Ecosystem.coral => 'Ocean',
    Ecosystem.mangrove => 'Mangrove',
    Ecosystem.tree => 'Forest',
  };
}

/// One teaching line under the preview: real name, status and a fun fact.
class _ChoiceFacts extends StatelessWidget {
  const _ChoiceFacts({required this.guide});
  final SpeciesGuide guide;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Wrap(
          spacing: Gap.sm,
          runSpacing: Gap.xs,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(guide.name, style: t.titleMedium?.copyWith(color: AppColors.navy)),
            Text(
              guide.latinName,
              style: t.bodySmall?.copyWith(color: AppColors.textMuted, fontStyle: FontStyle.italic),
            ),
            if (guide.status != null) IucnChip(guide.status!),
          ],
        ),
        const SizedBox(height: Gap.xs),
        Text(guide.funFacts.first, style: t.bodySmall?.copyWith(height: 1.4)),
      ],
    );
  }
}

class _SpeciesTile extends StatelessWidget {
  const _SpeciesTile({required this.species, required this.selected, required this.onTap});
  final PetSpecies species;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final guide = SpeciesGuide.find(species.id);
    return Semantics(
      selected: selected,
      inMutuallyExclusiveGroup: true,
      child: Material(
        color: selected ? AppColors.mint : AppColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(14),
          side: BorderSide(color: selected ? AppColors.primary : AppColors.border, width: selected ? 2 : 1),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(Gap.md),
            child: Row(
              children: [
                // Mascot art, not the API photo (those don't match the species).
                PetArt(species: species.id, stage: GrowthStage.adult, size: 56),
                const SizedBox(width: Gap.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: Gap.sm,
                        runSpacing: Gap.xs,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Text(species.name, style: t.titleSmall),
                          if (guide?.status != null) IucnChip(guide!.status!),
                        ],
                      ),
                      const SizedBox(height: Gap.xs),
                      Text(
                        guide?.diet ?? species.description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: t.bodySmall?.copyWith(color: AppColors.textMuted),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
