// Shop tables (NPC shops)
import type { ShopEntry } from '../types';

export const SHOPS: Record<string, ShopEntry[]> = {
  // 藥水店
  potion: [
    { item: 'p_hp_s', price: 50 }, { item: 'p_hp_m', price: 150 }, { item: 'p_hp_l', price: 400 },
    { item: 'p_mp_s', price: 50 }, { item: 'p_mp_m', price: 150 }, { item: 'p_mp_l', price: 400 },
    { item: 'p_hpmp', price: 900 }, { item: 'town_scroll', price: 200 },
  ],
  // 武器店(低階)
  weapon: [
    { item: 'w_wood_sword', price: 100 }, { item: 'w_novice_staff', price: 100 }, { item: 'w_peach_fan', price: 100 },
    { item: 'w_iron_sword', price: 900 }, { item: 'w_apprentice_staff', price: 900 }, { item: 'w_whisk', price: 900 },
    { item: 'w_steel_sword', price: 3500 }, { item: 'w_moonlight', price: 3500 }, { item: 'w_tao_fan', price: 3500 },
  ],
  // 防具店(低階)
  armor: [
    { item: 'a_cloth_robe', price: 80 }, { item: 'a_light_leather', price: 600 }, { item: 'a_iron_mail', price: 2600 },
    { item: 'h_cloth_cap', price: 120 }, { item: 'h_leather_helm', price: 700 }, { item: 'h_iron_helm', price: 2800 },
    { item: 'b_leather_bracer', price: 200 }, { item: 'b_iron_bracer', price: 1000 },
    { item: 'n_bone_necklace', price: 300 }, { item: 'n_jade_necklace', price: 1600 },
    { item: 'r_bronze_ring', price: 250 }, { item: 'r_silver_ring', price: 1400 },
  ],
  // 雜貨店
  grocery: [
    { item: 'pickaxe', price: 800 }, { item: 'town_scroll', price: 200 },
    { item: 'book_warrior_basic', price: 500 }, { item: 'book_wizard_fireball', price: 500 }, { item: 'book_taoist_heal', price: 500 },
  ],
};
