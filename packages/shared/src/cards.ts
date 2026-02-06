export interface CardTemplate {
  id: string;
  name: string;
  cost: number;
  description: string;
}

export const CARD_TEMPLATES: Record<string, CardTemplate> = {
  'zap': {
    id: 'zap',
    name: 'Zap',
    cost: 1,
    description: 'Deal 2 damage to the opponent.'
  },
  'intellect': {
    id: 'intellect',
    name: 'Intellect',
    cost: 3,
    description: 'Draw 2 cards.'
  },
  'fireball': {
    id: 'fireball',
    name: 'Fireball',
    cost: 4,
    description: 'Deal 5 damage to the opponent.'
  },
  'barrage': {
    id: 'barrage',
    name: 'Barrage',
    cost: 2,
    description: 'Deal 1 damage for each card in your hand.'
  },
  'recharge': {
    id: 'recharge',
    name: 'Recharge',
    cost: 0,
    description: 'Restore 1 Mana.'
  },
  'holy_light': {
    id: 'holy_light',
    name: 'Holy Light',
    cost: 2,
    description: 'Restore 5 Health.'
  },
  'cantrip': {
    id: 'cantrip',
    name: 'Cantrip',
    cost: 1,
    description: 'Draw 1 card.'
  },
  'snipe': {
    id: 'snipe',
    name: 'Snipe',
    cost: 2,
    description: 'Deal 3 damage to the opponent.'
  },
  'drain_life': {
    id: 'drain_life',
    name: 'Drain Life',
    cost: 3,
    description: 'Deal 2 damage to the opponent and restore 2 Health to yourself.'
  },
  'mind_blast': {
    id: 'mind_blast',
    name: 'Mind Blast',
    cost: 2,
    description: 'Deal 2 damage to BOTH players.'
  }
};

export const ALL_CARD_TEMPLATES = Object.values(CARD_TEMPLATES);
