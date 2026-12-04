import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import '../../core/theme/app_colors.dart';
import '../../core/theme/spacing.dart';
import '../../core/widgets/common.dart';
import '../../core/widgets/pet_art.dart';
import '../../models/gamification.dart';
import '../../services/game_service.dart';
import 'pet_needs.dart';
import 'species_guide.dart';

/// Sends one care action to the backend (and refreshes the session).
typedef CareCallback = Future<void> Function(CareAction action);

/// The pet's home: a habitat scene where the user feeds the right food,
/// clears litter and bonds with the pet, Widgetable style. Every drag has a
/// tap alternative (tap an item, then tap the pet or the bin).
class PetCareCard extends StatefulWidget {
  const PetCareCard({
    super.key,
    required this.pet,
    required this.onCare,
    this.store = const PetNeedsStore(),
    this.random,
    this.clock = DateTime.now,
  });

  final VirtualPet pet;
  final CareCallback onCare;
  final PetNeedsStore store;
  final Random? random;
  final DateTime Function() clock;

  @override
  State<PetCareCard> createState() => _PetCareCardState();
}

enum _Tone { good, wrong, info }

class _Note {
  const _Note(this.tone, this.title, this.body);
  final _Tone tone;
  final String title;
  final String body;
}

class _Heart {
  _Heart(this.id, this.at);
  final int id;
  final Offset at;
}

extension on CareAction {
  String get label => switch (this) {
    CareAction.feed => 'Feed',
    CareAction.clean => 'Clean',
    CareAction.play => 'Play',
  };

  String get meter => switch (this) {
    CareAction.feed => 'Fullness',
    CareAction.clean => 'Clean habitat',
    CareAction.play => 'Happiness',
  };

  IconData get icon => switch (this) {
    CareAction.feed => Icons.restaurant_rounded,
    CareAction.clean => Icons.cleaning_services_rounded,
    CareAction.play => Icons.favorite_rounded,
  };
}

class _PetCareCardState extends State<PetCareCard> with TickerProviderStateMixin {
  static const _sceneHeight = 300.0;
  static const _petSize = 180.0;

  /// Where each kind of litter lies in the scene (fractions of its size).
  static const _spots = {
    Trash.bottle: Offset(0.05, 0.68),
    Trash.can: Offset(0.06, 0.28),
    Trash.net: Offset(0.76, 0.3),
    Trash.snare: Offset(0.76, 0.3),
  };

  late final Random _random = widget.random ?? Random();
  late final _idle = AnimationController(vsync: this, duration: const Duration(milliseconds: 2400));
  late final _bounce = AnimationController(vsync: this, duration: const Duration(milliseconds: 550));
  late final _shake = AnimationController(vsync: this, duration: const Duration(milliseconds: 500));
  Timer? _ticker;

  PetNeeds? _needs;
  CareAction _mode = CareAction.feed;
  bool _busy = false;
  _Note? _note;

  /// Food or trash chosen by tap, waiting for a tap on the pet or the bin.
  Object? _picked;

  late List<Food> _tray = _newTray();
  final _refused = <Food>{};

  /// Litter still in the habitat; null when the habitat is clean.
  List<Trash>? _litter;

  /// Rubbing progress towards one bonding session (0 to 1).
  double _bond = 0;
  final _hearts = <_Heart>[];
  int _heartSeq = 0;
  double _rubSinceHeart = 0;

  SpeciesGuide get _guide => SpeciesGuide.of(widget.pet.species);
  String get _name => widget.pet.name;
  bool get _calm => MediaQuery.disableAnimationsOf(context);

  @override
  void initState() {
    super.initState();
    _load();
    _ticker = Timer.periodic(const Duration(minutes: 1), (_) => _decay());
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_calm) {
      _idle.stop();
    } else if (!_idle.isAnimating) {
      _idle.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(PetCareCard old) {
    super.didUpdateWidget(old);
    if (old.pet.id != widget.pet.id || old.pet.species != widget.pet.species) {
      _needs = null;
      _litter = null;
      _bond = 0;
      _note = null;
      _picked = null;
      _refused.clear();
      _tray = _newTray();
      _load();
    }
  }

  @override
  void dispose() {
    _ticker?.cancel();
    _idle.dispose();
    _bounce.dispose();
    _shake.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    final id = widget.pet.id;
    final stored = await widget.store.load(id, widget.clock());
    if (!mounted || id != widget.pet.id) return;
    setState(() {
      _needs = stored.decayed(widget.clock(), _guide.clock);
      _mode = _needs!.mostUrgent ?? CareAction.feed;
      _syncLitter();
    });
  }

  void _decay() {
    final needs = _needs;
    if (needs == null) return;
    setState(() {
      _needs = needs.decayed(widget.clock(), _guide.clock);
      _syncLitter();
    });
  }

  /// Litter appears once the habitat is no longer clean.
  void _syncLitter() {
    final needs = _needs;
    if (_litter == null && needs != null && !needs.satisfied(CareAction.clean)) {
      _litter = _guide.trash.keys.toList();
    }
  }

  List<Food> _newTray() {
    final right = _guide.foods.keys.toList()..shuffle(_random);
    final wrong = _guide.wrongFoods.keys.toList()..shuffle(_random);
    return [...right.take(2), ...wrong.take(2)]..shuffle(_random);
  }

  void _say(_Note note) => setState(() => _note = note);

  void _animate(AnimationController c) {
    if (!_calm) c.forward(from: 0);
  }

  void _setMode(CareAction mode) => setState(() {
    _mode = mode;
    _picked = null;
    _syncLitter();
  });

  void _pick(Object item) => setState(() => _picked = _picked == item ? null : item);

  // Feed

  void _offer(Food food) {
    if (_busy) return;
    final g = _guide;
    setState(() => _picked = null);
    if (!g.eats(food)) {
      _refused.add(food);
      _animate(_shake);
      _say(_Note(_Tone.wrong, '$_name turns away from the ${food.label.toLowerCase()}', g.wrongFoods[food]!));
      return;
    }
    if (_needs?.satisfied(CareAction.feed) ?? false) {
      _animate(_shake);
      _say(
        _Note(
          _Tone.info,
          '$_name is still full',
          '${g.mealHabit} Wild animals find their own food, and extra meals from people make them sick or dependent.',
        ),
      );
      return;
    }
    _animate(_bounce);
    _say(_Note(_Tone.good, 'Yum, ${food.label.toLowerCase()}!', g.foods[food]!));
    _submit(CareAction.feed);
  }

  // Clean

  void _binIt(Trash item) {
    final litter = _litter;
    if (_busy || litter == null || !litter.contains(item)) return;
    setState(() {
      litter.remove(item);
      _picked = null;
      _note = _Note(_Tone.good, '${item.label} removed', _guide.trash[item]!);
    });
    if (litter.isEmpty) _submit(CareAction.clean);
  }

  // Play

  void _rub(double distance, Offset at) {
    if (_busy) return;
    if (!_calm) {
      _rubSinceHeart += distance;
      if (_rubSinceHeart >= 60) {
        _rubSinceHeart = 0;
        setState(() => _hearts.add(_Heart(_heartSeq++, at)));
      }
    }
    if (_needs?.satisfied(CareAction.play) ?? false) {
      if (_note?.title != _contentNote.title) _say(_contentNote);
      return;
    }
    if (_bond >= 1) return;
    setState(() => _bond = (_bond + distance / 900).clamp(0.0, 1.0));
    if (_bond >= 1) _submit(CareAction.play);
  }

  _Note get _contentNote => _Note(
    _Tone.info,
    '$_name is calm and content',
    'Wild animals need quiet time too. Come back later to bond again.',
  );

  void _tapPet() {
    switch (_mode) {
      case CareAction.feed:
        final picked = _picked;
        if (picked is Food) {
          _offer(picked);
        } else {
          _say(
            _Note(
              _Tone.info,
              'Choose a food first',
              'Drag a food from the tray onto $_name, or tap a food and then tap $_name.',
            ),
          );
        }
      case CareAction.clean:
        _say(
          _Note(
            _Tone.info,
            'Litter goes in the bin',
            'Drag each piece of litter into the bin, or tap it and then tap the bin.',
          ),
        );
      case CareAction.play:
        _rub(180, const Offset(_petSize / 2, _petSize / 3));
    }
  }

  void _tapBin() {
    final picked = _picked;
    if (picked is Trash) {
      _binIt(picked);
    } else {
      _say(_Note(_Tone.info, 'Pick up some litter first', 'Tap a piece of litter in the habitat, then tap the bin.'));
    }
  }

  Future<void> _submit(CareAction action) async {
    setState(() => _busy = true);
    try {
      await widget.onCare(action);
      if (!mounted) return;
      final now = widget.clock();
      setState(() {
        _needs = (_needs ?? PetNeeds.fresh(now)).refilled(action, now, _guide.clock);
        switch (action) {
          case CareAction.feed:
            _tray = _newTray();
            _refused.clear();
          case CareAction.clean:
            _litter = null;
            _note = _Note(
              _Tone.good,
              'The habitat is clean',
              'Thanks to you, $_name\'s home is safe again. Picking up litter in real life helps wild animals too.',
            );
          case CareAction.play:
            _bond = 0;
            _note = _Note(_Tone.good, '$_name feels cared for', 'This is only a game. ${_guide.etiquette}');
        }
      });
      widget.store.save(widget.pet.id, _needs!);
    } catch (e) {
      if (!mounted) return;
      if (GameService.isPetResting(e)) {
        showMessage(context, '$_name needs a short rest. Try again in a few minutes.');
      } else {
        showError(context, e);
      }
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final needs = _needs;
    final note = _note == null
        ? const SizedBox(width: double.infinity)
        : Padding(
            padding: const EdgeInsets.only(top: Gap.md),
            child: _NoteCard(note: _note!, onClose: () => setState(() => _note = null)),
          );
    return Card(
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(height: _sceneHeight, child: _scene()),
          Padding(
            padding: const EdgeInsets.all(Gap.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    for (final a in CareAction.values) ...[
                      if (a != CareAction.feed) const SizedBox(width: Gap.sm),
                      Expanded(
                        child: _ModeTile(
                          action: a,
                          value: needs?[a],
                          wants: needs?.wants(a) ?? false,
                          selected: _mode == a,
                          onTap: () => _setMode(a),
                        ),
                      ),
                    ],
                  ],
                ),
                const SizedBox(height: Gap.md),
                switch (_mode) {
                  CareAction.feed => _feedPanel(),
                  CareAction.clean => _cleanPanel(),
                  CareAction.play => _playPanel(),
                },
                _calm ? note : AnimatedSize(duration: const Duration(milliseconds: 200), child: note),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _scene() {
    final pet = widget.pet;
    return HabitatBackground(
      ecosystem: pet.ecosystem,
      child: LayoutBuilder(
        builder: (context, box) {
          final litter = _mode == CareAction.clean ? (_litter ?? const <Trash>[]) : const <Trash>[];
          return Stack(
            children: [
              Positioned(
                left: Gap.md,
                top: Gap.md,
                child: _NamePill(name: pet.name, level: pet.level),
              ),
              Positioned(left: 0, right: 0, top: 52, child: Center(child: _Bubble(_bubbleText()))),
              Align(alignment: const Alignment(0, 0.75), child: _petTarget()),
              for (final t in litter)
                Positioned(
                  left: _spots[t]!.dx * box.maxWidth,
                  top: _spots[t]!.dy * box.maxHeight,
                  child: _trashPiece(t),
                ),
              if (_mode == CareAction.clean) Positioned(right: Gap.md, bottom: Gap.md, child: _bin()),
              if (_busy)
                const Positioned(
                  right: Gap.md,
                  top: Gap.md,
                  child: CircleAvatar(
                    radius: 16,
                    backgroundColor: Colors.white,
                    child: SizedBox.square(dimension: 18, child: CircularProgressIndicator(strokeWidth: 2.5)),
                  ),
                ),
            ],
          );
        },
      ),
    );
  }

  String _bubbleText() {
    if (_busy) return '...';
    return switch (_needs?.mostUrgent) {
      CareAction.feed => 'I\'m hungry',
      CareAction.clean => 'My home is messy',
      CareAction.play => 'Stay with me a while',
      null => _needs == null ? 'Hi!' : 'I feel great',
    };
  }

  Widget _petTarget() {
    final pet = widget.pet;
    final calm = _calm;
    Widget art = AnimatedBuilder(
      animation: Listenable.merge([_idle, _bounce, _shake]),
      child: PetArt(species: pet.species, stage: pet.stage, health: pet.health, size: _petSize),
      builder: (context, child) {
        final bob = calm ? 0.0 : -6 * Curves.easeInOut.transform(_idle.value);
        final hop = sin(_bounce.value * pi);
        final shake = sin(_shake.value * pi * 6) * 10 * (1 - _shake.value);
        return Transform.translate(
          offset: Offset(shake, bob - 18 * hop),
          child: Transform.scale(scale: 1 + 0.08 * hop, child: child),
        );
      },
    );

    art = Stack(
      clipBehavior: Clip.none,
      children: [
        art,
        for (final h in _hearts)
          Positioned(
            key: ValueKey(h.id),
            left: h.at.dx - 12,
            top: h.at.dy - 12,
            child: IgnorePointer(
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: 1),
                duration: const Duration(milliseconds: 900),
                onEnd: () => setState(() => _hearts.remove(h)),
                builder: (_, t, _) => Transform.translate(
                  offset: Offset(0, -50 * t),
                  child: Opacity(
                    opacity: 1 - t,
                    child: const Icon(Icons.favorite_rounded, color: AppColors.streak, size: 24),
                  ),
                ),
              ),
            ),
          ),
      ],
    );

    final playing = _mode == CareAction.play;
    final hint = switch (_mode) {
      CareAction.feed => _picked is Food ? 'Double tap to offer ${(_picked as Food).label}' : 'Choose a food first',
      CareAction.clean => null,
      CareAction.play => 'Double tap to pat $_name',
    };
    return DragTarget<Food>(
      onWillAcceptWithDetails: (_) => !_busy && _mode == CareAction.feed,
      onAcceptWithDetails: (d) => _offer(d.data),
      builder: (context, candidates, _) => Semantics(
        button: true,
        label: '$_name the ${_guide.nameInSentence}',
        hint: hint,
        child: GestureDetector(
          key: const ValueKey('pet-target'),
          behavior: HitTestBehavior.opaque,
          onTap: _tapPet,
          onHorizontalDragUpdate: playing ? (d) => _rub(d.delta.distance, d.localPosition) : null,
          onVerticalDragUpdate: playing ? (d) => _rub(d.delta.distance, d.localPosition) : null,
          child: DecoratedBox(
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: candidates.isNotEmpty ? Colors.white.withValues(alpha: 0.35) : null,
            ),
            child: art,
          ),
        ),
      ),
    );
  }

  Widget _trashPiece(Trash t) {
    final picked = _picked == t;
    final token = _Token(
      selected: picked,
      child: _ItemArt(asset: t.asset, icon: Icons.delete_outline_rounded, size: 40),
    );
    return Semantics(
      button: true,
      selected: picked,
      label: t.label,
      hint: 'Double tap to pick up, then double tap the bin',
      child: Draggable<Trash>(
        data: t,
        maxSimultaneousDrags: _busy ? 0 : 1,
        feedback: _ItemArt(asset: t.asset, icon: Icons.delete_outline_rounded, size: 56),
        childWhenDragging: const SizedBox.square(dimension: _Token.size),
        child: GestureDetector(key: ValueKey('trash-${t.id}'), onTap: () => _pick(t), child: token),
      ),
    );
  }

  Widget _bin() {
    final picked = _picked;
    return DragTarget<Trash>(
      onWillAcceptWithDetails: (_) => !_busy,
      onAcceptWithDetails: (d) => _binIt(d.data),
      builder: (context, candidates, _) => Semantics(
        button: true,
        label: 'Trash bin',
        hint: picked is Trash ? 'Double tap to throw away the ${picked.label.toLowerCase()}' : null,
        child: GestureDetector(
          key: const ValueKey('trash-bin'),
          onTap: _tapBin,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 150),
            width: 56,
            height: 56,
            decoration: BoxDecoration(
              color: candidates.isNotEmpty || picked is Trash ? AppColors.primary : AppColors.navy,
              shape: BoxShape.circle,
              border: Border.all(color: Colors.white, width: 3),
            ),
            child: const Icon(Icons.delete_rounded, color: Colors.white),
          ),
        ),
      ),
    );
  }

  Widget _hint(String text) =>
      Text(text, style: Theme.of(context).textTheme.bodySmall?.copyWith(color: AppColors.textMuted));

  Widget _feedPanel() {
    final g = _guide;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _hint('What does a ${g.nameInSentence} eat? Drag a food onto $_name, or tap a food and then tap $_name.'),
        const SizedBox(height: Gap.sm),
        Row(
          children: [
            for (final f in _tray) ...[
              if (f != _tray.first) const SizedBox(width: Gap.sm),
              Expanded(child: _foodTile(f)),
            ],
          ],
        ),
      ],
    );
  }

  Widget _foodTile(Food f) {
    final refused = _refused.contains(f);
    final picked = _picked == f;
    final t = Theme.of(context).textTheme;
    final tile = Container(
      key: ValueKey('food-${f.id}'),
      padding: const EdgeInsets.symmetric(vertical: Gap.sm, horizontal: Gap.xs),
      decoration: BoxDecoration(
        color: picked ? AppColors.mint : AppColors.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: picked ? AppColors.primary : AppColors.border, width: picked ? 2 : 1),
      ),
      child: Column(
        children: [
          Stack(
            alignment: Alignment.center,
            children: [
              Opacity(
                opacity: refused ? 0.35 : 1,
                child: _ItemArt(asset: f.asset, icon: Icons.restaurant_rounded, size: 44),
              ),
              if (refused) const Icon(Icons.block_rounded, color: AppColors.danger, size: 30),
            ],
          ),
          const SizedBox(height: Gap.xs),
          Text(
            f.label,
            textAlign: TextAlign.center,
            maxLines: 2,
            style: t.labelSmall?.copyWith(color: refused ? AppColors.textMuted : AppColors.text),
          ),
        ],
      ),
    );
    return Semantics(
      button: true,
      selected: picked,
      label: refused ? '${f.label}, not food for $_name' : f.label,
      hint: refused ? 'Double tap to read why' : 'Double tap to choose, then double tap $_name',
      excludeSemantics: true,
      onTap: () => refused ? _offer(f) : _pick(f),
      child: Draggable<Food>(
        data: f,
        maxSimultaneousDrags: _busy || refused ? 0 : 1,
        feedback: _ItemArt(asset: f.asset, icon: Icons.restaurant_rounded, size: 64),
        childWhenDragging: Opacity(opacity: 0.3, child: tile),
        child: GestureDetector(onTap: () => refused ? _offer(f) : _pick(f), child: tile),
      ),
    );
  }

  Widget _cleanPanel() {
    final litter = _litter;
    if (litter == null) {
      return _hint('$_name\'s habitat is clean. Litter builds up again over time, so check back later.');
    }
    if (litter.isEmpty) {
      return LoadingButton(
        label: 'Finish the clean-up',
        icon: Icons.check_rounded,
        loading: _busy,
        onPressed: () => _submit(CareAction.clean),
      );
    }
    final total = _guide.trash.length;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _hint('Drag each piece of litter into the bin, or tap it and then tap the bin.'),
        const SizedBox(height: Gap.sm),
        Progress((total - litter.length) / total),
        const SizedBox(height: Gap.xs),
        _hint('${total - litter.length} of $total picked up'),
      ],
    );
  }

  Widget _playPanel() {
    if (_needs?.satisfied(CareAction.play) ?? false) {
      return _hint('$_name is calm and content. Wild animals need quiet time too, so come back later.');
    }
    if (_bond >= 1 && !_busy) {
      return LoadingButton(
        label: 'Finish bonding',
        icon: Icons.favorite_rounded,
        loading: _busy,
        onPressed: () => _submit(CareAction.play),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        _hint('Rub $_name gently, or tap to pat. Calm, gentle company builds trust.'),
        const SizedBox(height: Gap.sm),
        Progress(_bond, color: AppColors.streak),
      ],
    );
  }
}

/// Care mode button that also shows its need meter.
class _ModeTile extends StatelessWidget {
  const _ModeTile({
    required this.action,
    required this.value,
    required this.wants,
    required this.selected,
    required this.onTap,
  });

  final CareAction action;
  final double? value;
  final bool wants;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final v = value ?? 0;
    final color = v >= PetNeeds.satisfiedFrom
        ? AppColors.success
        : (v >= PetNeeds.wantsBelow ? AppColors.accent : AppColors.warning);
    return Semantics(
      button: true,
      selected: selected,
      inMutuallyExclusiveGroup: true,
      label: '${action.label}. ${action.meter} ${(v * 100).round()} percent${wants ? ', needs you' : ''}',
      excludeSemantics: true,
      onTap: onTap,
      child: Material(
        color: selected ? AppColors.mint : AppColors.surface,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
          side: BorderSide(color: selected ? AppColors.primary : AppColors.border, width: selected ? 2 : 1),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.all(Gap.sm),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(action.icon, size: 18, color: selected ? AppColors.primary : AppColors.navy),
                    const SizedBox(width: Gap.xs),
                    Expanded(child: Text(action.label, style: t.titleSmall)),
                    if (wants)
                      Container(
                        width: 8,
                        height: 8,
                        decoration: const BoxDecoration(color: AppColors.warning, shape: BoxShape.circle),
                      ),
                  ],
                ),
                const SizedBox(height: Gap.sm),
                Progress(v, color: color, height: 6),
                const SizedBox(height: Gap.xs),
                Text(
                  action.meter,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: t.labelSmall?.copyWith(color: AppColors.textMuted),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _NamePill extends StatelessWidget {
  const _NamePill({required this.name, required this.level});
  final String name;
  final int level;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: Gap.md, vertical: 6),
      decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.9), borderRadius: BorderRadius.circular(20)),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            name,
            style: t.titleSmall?.copyWith(color: AppColors.navy, fontWeight: FontWeight.w800),
          ),
          const SizedBox(width: Gap.sm),
          Text('Level $level', style: t.labelSmall?.copyWith(color: AppColors.textMuted)),
        ],
      ),
    );
  }
}

class _Bubble extends StatelessWidget {
  const _Bubble(this.text);
  final String text;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: Gap.md, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(color: AppColors.navy.withValues(alpha: 0.12), blurRadius: 8, offset: const Offset(0, 2)),
        ],
      ),
      child: Text(
        text,
        style: Theme.of(context).textTheme.labelMedium?.copyWith(color: AppColors.navy, fontWeight: FontWeight.w700),
      ),
    );
  }
}

/// Round white token for litter lying in the habitat.
class _Token extends StatelessWidget {
  const _Token({required this.selected, required this.child});
  static const size = 52.0;
  final bool selected;
  final Widget child;

  @override
  Widget build(BuildContext context) => Container(
    width: size,
    height: size,
    alignment: Alignment.center,
    decoration: BoxDecoration(
      color: Colors.white.withValues(alpha: 0.85),
      shape: BoxShape.circle,
      border: Border.all(color: selected ? AppColors.primary : Colors.transparent, width: 3),
    ),
    child: child,
  );
}

/// Food or trash artwork, with an icon until the art file is available.
class _ItemArt extends StatelessWidget {
  const _ItemArt({required this.asset, required this.icon, required this.size});
  final String asset;
  final IconData icon;
  final double size;

  @override
  Widget build(BuildContext context) => SvgPicture.asset(
    asset,
    width: size,
    height: size,
    errorBuilder: (_, _, _) => Icon(icon, size: size * 0.7, color: AppColors.primary),
  );
}

class _NoteCard extends StatelessWidget {
  const _NoteCard({required this.note, required this.onClose});
  final _Note note;
  final VoidCallback onClose;

  @override
  Widget build(BuildContext context) {
    final t = Theme.of(context).textTheme;
    final (icon, fg, bg) = switch (note.tone) {
      _Tone.good => (Icons.eco_rounded, AppColors.success, AppColors.successBg),
      _Tone.wrong => (Icons.block_rounded, AppColors.warning, AppColors.warningBg),
      _Tone.info => (Icons.lightbulb_outline_rounded, AppColors.primary, AppColors.mint),
    };
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.fromLTRB(Gap.md, Gap.md, Gap.xs, Gap.md),
        decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(12)),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: fg),
            const SizedBox(width: Gap.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(note.title, style: t.titleSmall?.copyWith(color: AppColors.navy)),
                  const SizedBox(height: 2),
                  Text(note.body, style: t.bodySmall?.copyWith(height: 1.4)),
                ],
              ),
            ),
            IconButton(
              tooltip: 'Dismiss',
              visualDensity: VisualDensity.compact,
              onPressed: onClose,
              icon: const Icon(Icons.close_rounded, size: 18),
            ),
          ],
        ),
      ),
    );
  }
}
