import '../../models/conservation.dart';
import '../../models/gamification.dart';
import 'pet_needs.dart';

/// Everything the care game offers as food. Natural foods are right for some
/// species and wrong for others; junk foods are never right.
enum Food {
  seagrass('seagrass', 'Seagrass'),
  algae('algae', 'Algae'),
  plankton('plankton', 'Plankton'),
  shrimp('shrimp', 'Tiny shrimp'),
  snail('snail', 'Snails'),
  fig('fig', 'Wild figs'),
  fruit('fruit', 'Forest fruit'),
  leaves('leaves', 'Young leaves'),
  honey('honey', 'Wild honey'),
  termites('termites', 'Termites'),
  plasticBag(
    'plastic_bag',
    'Plastic bag',
    junkLesson: 'Plastic is not food. Animals that swallow it feel full but starve, because it blocks their stomach.',
  ),
  bread(
    'bread',
    'Bread',
    junkLesson:
        'Bread fills wild animals up without the nutrients they need, and leftovers pollute the water and soil.',
  ),
  chips(
    'chips',
    'Chips',
    junkLesson: 'Salty, oily snacks make wild animals sick. Animals fed by people also lose their fear of humans, which puts them in danger.',
  ),
  candy(
    'candy',
    'Candy',
    junkLesson:
        'Sugar harms bodies built for wild food. Animals that get treats start begging near roads and villages.',
  );

  const Food(this.id, this.label, {this.junkLesson});
  final String id;
  final String label;

  /// Why people food or litter is never right, for any species.
  final String? junkLesson;

  bool get isJunk => junkLesson != null;
  String get asset => 'assets/images/food_$id.svg';
}

/// Litter that shows up in a habitat for the clean-up game.
enum Trash {
  bottle('bottle', 'Plastic bottle'),
  net('net', 'Ghost net'),
  can('can', 'Drink can'),
  snare('snare', 'Wire snare');

  const Trash(this.id, this.label);
  final String id;
  final String label;

  String get asset => 'assets/images/trash_$id.svg';
}

/// IUCN Red List categories, in order of risk.
enum IucnStatus {
  notEvaluated('Not evaluated'),
  leastConcern('Least concern'),
  nearThreatened('Near threatened'),
  vulnerable('Vulnerable'),
  endangered('Endangered'),
  criticallyEndangered('Critically endangered');

  const IucnStatus(this.label);
  final String label;

  bool get threatened => index >= vulnerable.index;
}

/// Trash lessons per habitat; species can override one with a sharper example.
const _trashByEcosystem = <Ecosystem, Map<Trash, String>>{
  Ecosystem.coral: {
    Trash.bottle:
        'A plastic bottle can last hundreds of years in the sea, slowly breaking into tiny bits that animals swallow.',
    Trash.net: 'Lost fishing nets, called ghost nets, drift for years and keep trapping turtles, mantas and fish.',
    Trash.can: 'Cans rust and leave sharp edges on the reef. Aluminium can be recycled again and again, so recycle it.',
  },
  Ecosystem.mangrove: {
    Trash.bottle: 'Mangrove roots trap floating plastic, which smothers the mud where crabs and young fish live.',
    Trash.can: 'Sharp, rusty cans cut crabs and birds that search the mud for food. Recycle cans instead.',
    Trash.net: 'Abandoned nets and crab traps keep catching animals long after the fishers have gone.',
  },
  Ecosystem.tree: {
    Trash.snare: 'Wire snares are illegal traps that catch and injure any animal that steps in. In real life, don\'t touch one: report it to forest rangers.',
    Trash.can: 'Animals cut their tongues and paws on sharp cans while licking out sweet leftovers.',
    Trash.bottle: 'Bottles left in the forest can trap small animals and take hundreds of years to break down.',
  },
};

/// Field-guide facts and care rules for one pet species. Facts are kept
/// short and match IUCN Red List and common field-guide sources.
class SpeciesGuide {
  const SpeciesGuide({
    required this.id,
    required this.name,
    required this.latinName,
    required this.ecosystem,
    required this.status,
    this.statusNote,
    required this.habitat,
    required this.diet,
    required this.mealHabit,
    required this.foods,
    required this.wrongFoods,
    required this.clock,
    required this.etiquette,
    required this.threats,
    required this.help,
    required this.funFacts,
    this.trashOverrides = const {},
  });

  /// `species_id` from `/pets/species` (or a legacy ecosystem id).
  final String id;

  /// Common name in sentence case, e.g. "Green turtle".
  final String name;
  final String latinName;
  final Ecosystem ecosystem;

  /// Null when one category doesn't fit (a group of species).
  final IucnStatus? status;
  final String? statusNote;
  final String habitat;
  final String diet;

  /// How and how often the real animal eats.
  final String mealHabit;

  /// Right foods and the fact shown when the pet eats each one.
  final Map<Food, String> foods;

  /// Wrong foods and why. Use [_wrong] to fill in junk-food lessons.
  final Map<Food, String> wrongFoods;
  final NeedClock clock;

  /// How to behave around the real animal; shown after bonding.
  final String etiquette;
  final List<String> threats;
  final List<String> help;
  final List<String> funFacts;
  final Map<Trash, String> trashOverrides;

  /// [name] for use mid-sentence ("a green turtle"), keeping proper nouns
  /// such as "Bornean" capitalised.
  String get nameInSentence => name.startsWith('Bornean') ? name : name[0].toLowerCase() + name.substring(1);

  bool eats(Food f) => foods.containsKey(f);

  /// Trash that turns up in this species' habitat, with its lesson.
  Map<Trash, String> get trash => {
    for (final e in _trashByEcosystem[ecosystem]!.entries) e.key: trashOverrides[e.key] ?? e.value,
  };

  /// Every image this guide uses.
  Iterable<String> get assets => [
    for (final f in foods.keys) f.asset,
    for (final f in wrongFoods.keys) f.asset,
    for (final t in trash.keys) t.asset,
  ];

  /// Guide for [species]. Legacy pets keep working: `coral` (and unknown
  /// ocean species) get the coral guide; `mangrove` and `tree` use the mud
  /// crab and the hornbill.
  static SpeciesGuide of(String species) =>
      _byId[species] ??
      switch (PetSpecies.ecosystemFor(species)) {
        Ecosystem.coral => _coral,
        Ecosystem.mangrove => _byId['crab']!,
        Ecosystem.tree => _byId['hornbill']!,
      };

  /// The nine species offered by `/pets/species`.
  static List<SpeciesGuide> get all => _species;

  static SpeciesGuide? find(String species) => _byId[species];
}

/// Junk foods get the shared lesson unless [special] gives a sharper one.
Map<Food, String> _wrong(List<Food> junk, [Map<Food, String> special = const {}]) => {
  for (final f in junk) f: f.junkLesson!,
  ...special,
};

final Map<String, SpeciesGuide> _byId = {for (final g in _species) g.id: g};

final _coral = SpeciesGuide(
  id: 'coral',
  name: 'Reef-building coral',
  latinName: 'Acropora',
  ecosystem: Ecosystem.coral,
  status: null,
  statusNote: 'Status varies by species. The IUCN found in 2024 that 44% of reef-building corals face extinction.',
  habitat: 'Shallow, sunlit tropical reefs, including Indonesia\'s Coral Triangle.',
  diet: 'Gets most of its food from tiny algae living inside it, and catches plankton at night.',
  mealHabit: 'Coral polyps stretch out their tentacles to catch plankton, mostly at night.',
  foods: {
    Food.plankton: 'At night, coral polyps stretch out tiny tentacles to catch drifting plankton.',
    Food.shrimp: 'Corals sting and catch tiny drifting animals, like baby shrimp, with their tentacles.',
  },
  wrongFoods: _wrong(
    [Food.bread],
    {
      Food.algae: 'Corals don\'t eat seaweed. Their food comes from tiny algae living inside them, while seaweed growing on top smothers them.',
      Food.plasticBag: 'Coral touching plastic is far more likely to get sick. Plastic is never food for a reef.',
    },
  ),
  clock: const NeedClock(meal: Duration(hours: 12), play: Duration(hours: 24)),
  etiquette: 'Never touch or stand on coral when you snorkel: one touch can damage the living polyps.',
  threats: ['Warming seas that cause bleaching', 'Pollution and plastic', 'Destructive fishing with bombs or poison'],
  help: ['Never touch coral or buy coral souvenirs', 'Use reef-safe sunscreen', 'Save energy to slow sea warming'],
  funFacts: [
    'A coral is a colony of thousands of tiny animals called polyps.',
    'Coral reefs cover less than 1% of the ocean floor but shelter about a quarter of all sea life.',
  ],
);

final _species = <SpeciesGuide>[
  SpeciesGuide(
    id: 'turtle',
    name: 'Green turtle',
    latinName: 'Chelonia mydas',
    ecosystem: Ecosystem.coral,
    status: IucnStatus.leastConcern,
    statusNote: 'Moved from endangered to least concern in 2025 after decades of nest protection. Some populations are still threatened.',
    habitat: 'Seagrass meadows and coral reefs in warm seas. Indonesia has some of its biggest nesting beaches.',
    diet: 'Adults graze on seagrass and algae.',
    mealHabit: 'Adult green turtles graze on seagrass and algae for several hours every day.',
    foods: {
      Food.seagrass: 'Grazing turtles trim seagrass like a lawn mower, which keeps the meadow healthy.',
      Food.algae: 'Adult green turtles are the only sea turtles that eat mostly plants.',
    },
    wrongFoods: _wrong(
      [Food.chips],
      {
        Food.plasticBag: 'Sea turtles can mistake floating plastic bags for jellyfish or seaweed. The plastic blocks their gut, so they starve.',
        Food.bread: 'Turtles fed by tourists learn to swim up to boats, where propellers can hurt them. Bread has none of the goodness of seagrass.',
      },
    ),
    clock: const NeedClock(meal: Duration(hours: 6), play: Duration(hours: 16)),
    etiquette: 'Touching real turtles stresses them and is illegal in many places. Give them space when you snorkel.',
    threats: [
      'Swallowing plastic and getting caught in fishing nets',
      'Poaching of eggs and turtles',
      'Nesting beaches lost to building and bright lights',
    ],
    help: [
      'Say no to plastic bags and straws',
      'Never buy turtle eggs, meat or shell souvenirs',
      'Keep nesting beaches dark and free of litter',
    ],
    funFacts: [
      'Green turtles are named for the green colour of their body fat, not their shells.',
      'Females swim back to the beach where they hatched to lay their own eggs.',
      'Warmer sand hatches more females, and cooler sand more males.',
    ],
    trashOverrides: {Trash.net: 'Turtles caught in ghost nets can\'t swim up to breathe, and many drown.'},
  ),
  SpeciesGuide(
    id: 'clownfish',
    name: 'Clownfish',
    latinName: 'Amphiprion ocellaris',
    ecosystem: Ecosystem.coral,
    status: IucnStatus.leastConcern,
    statusNote: 'Still common, but heavily collected for home aquariums.',
    habitat: 'Shallow coral reefs of the Indo-Pacific, living among the tentacles of sea anemones.',
    diet: 'Eats plankton, algae and tiny shrimp-like animals.',
    mealHabit: 'Clownfish snack on plankton many times a day, never straying far from their anemone.',
    foods: {
      Food.plankton: 'Clownfish dart out to catch plankton, then hurry back to the safety of their anemone.',
      Food.algae: 'Clownfish are omnivores: they nibble algae and even eat scraps from their anemone\'s meals.',
      Food.shrimp: 'Tiny shrimp-like copepods are a favourite clownfish snack.',
    },
    wrongFoods: _wrong(
      [Food.chips, Food.candy],
      {Food.bread: 'Bread is junk food for reef fish. Leftovers rot and feed the algae that smother the reef.'},
    ),
    clock: const NeedClock(meal: Duration(hours: 3), play: Duration(hours: 12)),
    etiquette: 'Never touch anemones or clownfish on a dive. Anemones are delicate, and clownfish defend their home.',
    threats: [
      'Coral bleaching from warming seas, which harms their anemones too',
      'Over-collecting for home aquariums',
      'Pollution and destructive fishing',
    ],
    help: [
      'Choose captive-bred fish if you keep an aquarium',
      'Use reef-safe sunscreen and never touch coral',
      'Save energy to slow sea warming',
    ],
    funFacts: [
      'A slimy coat lets clownfish live safely among an anemone\'s stinging tentacles.',
      'Clownfish all start life as males. The biggest fish in a group becomes the female.',
    ],
  ),
  SpeciesGuide(
    id: 'manta_ray',
    name: 'Reef manta ray',
    latinName: 'Mobula alfredi',
    ecosystem: Ecosystem.coral,
    status: IucnStatus.vulnerable,
    statusNote: 'Fully protected in Indonesian waters since 2014.',
    habitat: 'Coastal reefs and cleaning stations, such as those in Raja Ampat and Komodo.',
    diet: 'Filters plankton and tiny shrimp from the water.',
    mealHabit: 'Reef mantas feed in plankton-rich water every day, sometimes swimming in loops to scoop up more.',
    foods: {
      Food.plankton: 'Mantas unroll the fins on their head to funnel plankton into their wide mouths.',
      Food.shrimp: 'Tiny shrimp like krill make up much of a manta\'s diet.',
    },
    wrongFoods: _wrong(
      [Food.bread],
      {
        Food.plasticBag: 'Mantas filter huge amounts of water and swallow plastic bits along with their plankton.',
        Food.seagrass: 'Mantas don\'t eat plants. They filter tiny animals from the water.',
      },
    ),
    clock: const NeedClock(meal: Duration(hours: 4), play: Duration(hours: 12)),
    etiquette: 'Real mantas are curious about divers, but touching them rubs off the slime that protects their skin.',
    threats: [
      'Hunting for their gill plates, sold as traditional medicine',
      'Getting tangled in fishing gear',
      'Plastic in the water they filter',
    ],
    help: [
      'Never buy gill plate products',
      'Swim with mantas only with operators that keep their distance',
      'Cut down on single-use plastic',
    ],
    funFacts: [
      'A reef manta\'s wings can span up to about 5 metres.',
      'Each manta has its own pattern of spots on its belly, like a fingerprint.',
      'Mantas have one of the biggest brains for their body size of any fish.',
    ],
    trashOverrides: {Trash.net: 'Mantas tangled in ghost nets and fishing line can lose parts of their fins.'},
  ),
  SpeciesGuide(
    id: 'crab',
    name: 'Mud crab',
    latinName: 'Scylla serrata',
    ecosystem: Ecosystem.mangrove,
    status: IucnStatus.notEvaluated,
    statusNote: 'Not yet assessed by the IUCN, but heavily fished across Southeast Asia.',
    habitat: 'Muddy mangrove forests and estuaries of the Indo-Pacific.',
    diet: 'Eats snails, clams, small crabs and shrimp.',
    mealHabit: 'Mud crabs forage mostly at night and when the high tide floods the mangroves.',
    foods: {
      Food.snail: 'Mud crabs crack snail shells open with their powerful claws.',
      Food.shrimp: 'Mud crabs also hunt small shrimp and clean up dead animals in the mangroves.',
    },
    wrongFoods: _wrong([Food.plasticBag, Food.bread, Food.chips]),
    clock: const NeedClock(meal: Duration(hours: 12), play: Duration(hours: 24)),
    etiquette: 'Mud crabs have very strong claws. Watch them from a distance in the mangroves.',
    threats: [
      'Mangroves cleared for shrimp ponds and buildings',
      'Catching crabs that are too small or carrying eggs',
      'Plastic and pollution in rivers and estuaries',
    ],
    help: [
      'Don\'t buy small crabs or females carrying eggs',
      'Join or support mangrove planting',
      'Keep rivers and coasts free of trash',
    ],
    funFacts: [
      'A mud crab can regrow a lost claw over a few moults.',
      'Their burrows let air and water into the mud, which helps mangrove trees grow.',
    ],
  ),
  SpeciesGuide(
    id: 'seahorse',
    name: 'Spotted seahorse',
    latinName: 'Hippocampus kuda',
    ecosystem: Ecosystem.coral,
    status: IucnStatus.vulnerable,
    habitat: 'Seagrass meadows, mangroves and shallow reefs in the Indo-Pacific.',
    diet: 'Snaps up live plankton and tiny shrimp.',
    mealHabit: 'With no stomach, food passes through a seahorse fast, so it hunts tiny prey almost all day.',
    foods: {
      Food.plankton: 'Seahorses suck prey in through their snout like a straw, in a split second.',
      Food.shrimp: 'Seahorses are ambush hunters: they wait very still, then snap up tiny shrimp.',
    },
    wrongFoods: _wrong(
      [Food.bread, Food.chips],
      {Food.algae: 'Seahorses don\'t eat plants. They only eat tiny live animals.'},
    ),
    clock: const NeedClock(meal: Duration(hours: 2), play: Duration(hours: 12)),
    etiquette: 'Seahorses stress easily. Divers should look, but never touch or move them.',
    threats: [
      'Caught by accident in shrimp trawls',
      'Dried and sold for traditional medicine and souvenirs',
      'Loss of seagrass meadows',
    ],
    help: [
      'Never buy dried seahorses',
      'Protect seagrass: don\'t trample it or drop anchors on it',
      'Choose seafood from fisheries that avoid bottom trawling',
    ],
    funFacts: [
      'Male seahorses carry the eggs in a pouch and give birth to the babies.',
      'Seahorses have no teeth and no stomach.',
      'Each eye moves on its own, so a seahorse can look two ways at once.',
    ],
  ),
  SpeciesGuide(
    id: 'hornbill',
    name: 'Rhinoceros hornbill',
    latinName: 'Buceros rhinoceros',
    ecosystem: Ecosystem.tree,
    status: IucnStatus.vulnerable,
    habitat: 'Tall lowland rainforest in Borneo, Sumatra, Java and the Malay Peninsula.',
    diet: 'Eats mostly figs and other fruit, plus some insects.',
    mealHabit: 'Rhinoceros hornbills spend much of the day in fruiting trees, especially figs.',
    foods: {
      Food.fig: 'Fig trees fruit at different times all year, so they feed hornbills when other fruit is scarce.',
      Food.fruit: 'Hornbills swallow fruit whole and drop the seeds far away, planting new trees.',
    },
    wrongFoods: _wrong([Food.bread, Food.chips, Food.candy]),
    clock: const NeedClock(meal: Duration(hours: 4), play: Duration(hours: 12)),
    etiquette: 'Hornbills need tall old trees to nest in. Keep your distance, especially in nesting season.',
    threats: [
      'Logging of the tall old trees they nest in',
      'Hunting, often by poachers who confuse it with the helmeted hornbill',
      'Forest fires',
    ],
    help: [
      'Support forest protection and tree planting',
      'Never buy hornbill feathers or carvings',
      'Report hunting of protected birds',
    ],
    funFacts: [
      'Hornbills are called farmers of the forest because they spread the seeds of the fruit they eat.',
      'The female seals herself inside a tree hole to nest, and the male feeds her through a slit.',
      'The hollow orange casque on its bill helps make its calls louder.',
    ],
  ),
  SpeciesGuide(
    id: 'deer',
    name: 'Lesser mouse-deer',
    latinName: 'Tragulus kanchil',
    ecosystem: Ecosystem.tree,
    status: IucnStatus.leastConcern,
    statusNote: 'Still widespread, but hunting and forest loss are reducing it in many places.',
    habitat: 'Forest floor and thick undergrowth across Southeast Asia, including Borneo and Sumatra.',
    diet: 'Eats fallen fruit, shoots and young leaves.',
    mealHabit: 'Mouse-deer feed several times a day on small fallen fruits, shoots and young leaves.',
    foods: {
      Food.fruit: 'Mouse-deer follow fruiting trees and pick up fruit dropped by monkeys and birds.',
      Food.leaves: 'Like cows, mouse-deer chew the cud to digest leaves.',
    },
    wrongFoods: _wrong([Food.plasticBag, Food.chips, Food.candy]),
    clock: const NeedClock(meal: Duration(hours: 6), play: Duration(hours: 16)),
    etiquette: 'Mouse-deer are shy and easily frightened. If you see one, stay still and quiet.',
    threats: ['Snares and hunting for meat', 'Forest loss'],
    help: ['Report snares to forest rangers', 'Don\'t buy wild meat', 'Support forest protection'],
    funFacts: [
      'It is one of the smallest hoofed mammals, about the size of a rabbit.',
      'Mouse-deer are not true deer. Males have small tusks instead of antlers.',
      'Sang Kancil, the clever hero of Indonesian and Malay folk tales, is a mouse-deer.',
    ],
    trashOverrides: {
      Trash.snare: 'Small ground animals like mouse-deer are often caught in snares. In real life, don\'t touch one: report it to forest rangers.',
    },
  ),
  SpeciesGuide(
    id: 'orangutan',
    name: 'Bornean orangutan',
    latinName: 'Pongo pygmaeus',
    ecosystem: Ecosystem.tree,
    status: IucnStatus.criticallyEndangered,
    habitat: 'Lowland rainforest and peat swamp forest in Borneo.',
    diet: 'Eats mostly fruit, plus leaves, bark and insects.',
    mealHabit: 'Orangutans spend much of their day eating, mostly ripe fruit.',
    foods: {
      Food.fruit: 'Orangutans remember where and when forest trees will fruit.',
      Food.fig: 'Figs are a backup food orangutans rely on when other fruit runs out.',
      Food.leaves: 'When fruit is scarce, orangutans eat young leaves and bark.',
      Food.termites: 'Termites and ants add protein to an orangutan\'s fruit-heavy diet.',
    },
    wrongFoods: _wrong(
      [Food.bread, Food.chips],
      {
        Food.candy: 'Orangutans fed sweets by visitors get sick and lose their fear of people. Rescue centres feed them forest food so they can return to the wild.',
      },
    ),
    clock: const NeedClock(meal: Duration(hours: 4), play: Duration(hours: 8)),
    etiquette: 'Orangutans can catch human illnesses like colds, so rescue centres keep visitors at a distance.',
    threats: [
      'Forest lost to plantations, logging and fires',
      'Illegal pet trade',
      'Conflict with farmers when forests shrink',
    ],
    help: [
      'Choose products with certified sustainable palm oil',
      'Never pose for photos with captive orangutans',
      'Support replanting of Borneo\'s forests',
    ],
    funFacts: [
      'Orangutans build a fresh nest of branches in the trees almost every night.',
      'A mother cares for her baby for about 7 to 8 years, longer than almost any other animal.',
      '"Orangutan" comes from Malay words meaning "person of the forest".',
    ],
    trashOverrides: {
      Trash.snare: 'Snares set for pigs and deer can catch orangutans by the hand or foot. In real life, report snares to forest rangers.',
    },
  ),
  SpeciesGuide(
    id: 'sun_bear',
    name: 'Sun bear',
    latinName: 'Helarctos malayanus',
    ecosystem: Ecosystem.tree,
    status: IucnStatus.vulnerable,
    habitat: 'Tropical rainforest across Southeast Asia, including Borneo and Sumatra.',
    diet: 'Eats termites, beetle grubs, honey and fruit.',
    mealHabit: 'Sun bears roam for hours, ripping open logs for insects and climbing trees for honey and fruit.',
    foods: {
      Food.termites: 'Sun bears rip open rotting logs with their long claws to reach termites.',
      Food.honey:
          'In Indonesia it is called beruang madu, the honey bear. Its long tongue reaches deep into bee nests.',
      Food.fruit: 'When forest trees fruit, sun bears feast and spread the seeds.',
      Food.fig: 'Figs are one of the fruits sun bears depend on.',
    },
    wrongFoods: _wrong(
      [Food.bread],
      {
        Food.candy: 'Bears that get human food learn to raid bins and farms, which often ends badly for the bear.',
        Food.chips: 'Bears that get human food learn to raid bins and farms, which often ends badly for the bear.',
      },
    ),
    clock: const NeedClock(meal: Duration(hours: 6), play: Duration(hours: 12)),
    etiquette: 'Sun bears are strong wild animals. Never keep one as a pet: cubs taken from the wild rarely go back.',
    threats: ['Forest loss and fires', 'Poaching for bile and body parts', 'Cubs taken to be sold as pets'],
    help: [
      'Never buy bear bile products',
      'Don\'t keep wild animals as pets',
      'Support forest patrols that remove snares',
    ],
    funFacts: [
      'Sun bears are the smallest bears in the world.',
      'Their tongue can be 20 to 25 cm long, perfect for honey and termites.',
      'Every sun bear has its own golden chest patch.',
    ],
    trashOverrides: {
      Trash.snare: 'Snares set for other animals often catch sun bears, and many lose a paw. In real life, report snares to forest rangers.',
    },
  ),
];
