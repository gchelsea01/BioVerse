Drop artist PNGs here using the exact names in docs/ASSETS.md
(e.g. pet_coral_adult.png, habitat_reef.png). The app picks them up
automatically; until then it draws placeholders.

## Species mascots and item icons (vector)

Hand-written SVGs drawn to match the design team's mascot style (pet_coral_*,
pet_tree): 2-tone gradient bodies, #DAF4F1 gloss specks, #6A6A6A ground shadow,
small black eyes with a white highlight, pink cheeks and a thin smile. They use
only flutter_svg-safe elements (no CSS, filters, masks, text or images).

Mascots (viewBox 0 0 100 100):
pet_turtle (green sea turtle), pet_clownfish, pet_manta_ray (reef manta),
pet_crab (mud crab, Scylla serrata), pet_seahorse, pet_hornbill (rhinoceros
hornbill), pet_deer (kancil / lesser mouse-deer, no antlers), pet_orangutan,
pet_sun_bear.

Items (viewBox 0 0 48 48, no faces):
- Foods: food_seagrass, food_algae, food_plankton, food_shrimp, food_snail,
  food_fig, food_fruit (rambutan), food_leaves, food_honey, food_termites
- Wrong foods: food_plastic_bag (looks like a jellyfish), food_bread,
  food_chips, food_candy
- Habitat trash: trash_bottle, trash_net (ghost net), trash_can, trash_snare
