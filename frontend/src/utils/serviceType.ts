export type ServiceIntentKey = 'gym' | 'spa' | 'esport' | 'hair-salon' | 'nail-salon' | 'massage' | 'yoga' | 'barber' | 'default';

type ServiceTextSource = {
  category?: unknown;
  title?: unknown;
  name?: unknown;
  description?: unknown;
  tags?: unknown;
  businessCategory?: unknown;
  businessName?: unknown;
  businessDescription?: unknown;
};

const SERVICE_KEYWORDS: Record<Exclude<ServiceIntentKey, 'default'>, string[]> = {
  gym: [
    'gym',
    'fitness',
    'workout',
    'trainer',
    'training',
    'strength',
    'cardio',
    'weight',
    'weights',
    'dumbbell',
    'treadmill',
    'hiit',
    'crossfit',
    'membership',
    'personal training',
    'fit',
    'exercise',
    'athletic',
    'спорт',
    'дасгал',
    'биеийн тамир',
    'булчин',
    'хүчний',
  ],
  esport: [
    'esport',
    'e-sport',
    'e sport',
    'sports club',
    'sports-club',
    'sports & fitness',
    'sports and fitness',
    'sports',
  ],
  spa: [
    'spa',
    'wellness',
    'sauna',
    'steam',
    'relax',
    'relaxation',
    'rejuvenation',
    'retreat',
    'body treatment',
    'facial spa',
    'holistic',
    'serenity',
    'calm',
    'peaceful',
    'амралт',
    'тайвшрал',
    'тайвшруулах',
    'wellbeing',
  ],
  'hair-salon': [
    'hair',
    'haircut',
    'barber',
    'beard',
    'styling',
    'style',
    'blow dry',
    'blowdry',
    'color',
    'colour',
    'salon',
    'fade',
    'trim',
    'wash',
    'үс',
    'засалт',
    'үс засалт',
    'үс будах',
    'сүлжих',
    'үс хатаах',
  ],
  'nail-salon': [
    'nail',
    'nails',
    'manicure',
    'pedicure',
    'gel',
    'acrylic',
    'nail art',
    'makeup',
    'facial',
    'skincare',
    'skin care',
    'beauty',
    'lash',
    'lashes',
    'brow',
    'brows',
    'сормуус',
    'хөмсөг',
    'нүүр будалт',
    'арьс арчилгаа',
    'гоо сайхан',
  ],
  massage: [
    'massage',
    'массаж',
    'therapy',
    'therapist',
    'deep tissue',
    'sports massage',
    'reflexology',
    'recovery',
    'neck',
    'shoulder',
    'full body',
    'relief',
    'healing',
    'body work',
    'bodywork',
  ],
  yoga: [
    'yoga',
    'йог',
    'meditation',
    'mindfulness',
    'stretch',
    'stretching',
    'mobility',
    'breathing',
    'pranayama',
    'asana',
    'flow',
    'calm',
    'sun salutation',
    'restorative',
    'yin',
    'vinyasa',
    'balance',
  ],
  barber: [
    'barber',
    'beard',
    'fade',
    'clipper',
    'razor',
    'shave',
    'gentleman',
    'men grooming',
    'men’s grooming',
    'men grooming',
    'mens grooming',
    'эрэгтэй',
    'сахал',
  ],
};

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function toText(value: unknown): string {
  if (typeof value === 'string') return value.trim().toLowerCase();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value).trim().toLowerCase();
  return '';
}

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_/|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function collectTexts(source?: ServiceTextSource | null): string[] {
  if (!source) return [];

  const texts: string[] = [
    toText(source.category),
    toText(source.title),
    toText(source.name),
    toText(source.description),
    toText(source.businessCategory),
    toText(source.businessName),
    toText(source.businessDescription),
  ];

  const rawTags = source.tags;
  if (Array.isArray(rawTags)) {
    for (const tag of rawTags) texts.push(toText(tag));
  } else if (isNonEmptyString(rawTags)) {
    texts.push(toText(rawTags));
  }

  return texts.map(normalize).filter((value) => value.length > 0);
}

function scoreKeywords(text: string, keywords: string[]): number {
  let score = 0;
  for (const keyword of keywords) {
    const normalizedKeyword = normalize(keyword);
    if (!normalizedKeyword) continue;
    if (text.includes(normalizedKeyword)) score += normalizedKeyword.length >= 10 ? 3 : 1;
  }
  return score;
}

function scoreType(text: string, keywords: string[]): number {
  const baseScore = scoreKeywords(text, keywords);

  if (baseScore <= 0) return 0;

  const bonusHints = [
    text.includes('premium') ? 0.5 : 0,
    text.includes('studio') ? 0.25 : 0,
    text.includes('center') ? 0.25 : 0,
    text.includes('club') ? 0.25 : 0,
    text.includes('lounge') ? 0.25 : 0,
  ].reduce((sum, value) => sum + value, 0);

  return baseScore + bonusHints;
}

function resolveDirectType(texts: string[]): ServiceIntentKey | null {
  const combined = texts.join(' ');

  if (
    combined.includes('esport') ||
    combined.includes('e-sport') ||
    combined.includes('e sport') ||
    combined.includes('sports club') ||
    combined.includes('sports-club') ||
    combined.includes('sports & fitness') ||
    combined.includes('sports and fitness')
  ) {
    return 'esport';
  }

  if (
    combined.includes('gym') ||
    combined.includes('fitness') ||
    combined.includes('workout') ||
    combined.includes('trainer') ||
    combined.includes('strength') ||
    combined.includes('cardio') ||
    combined.includes('биеийн тамир') ||
    combined.includes('дасгал')
  ) {
    return 'gym';
  }

  if (
    combined.includes('massage') ||
    combined.includes('массаж') ||
    combined.includes('therapy') ||
    combined.includes('deep tissue') ||
    combined.includes('sports massage') ||
    combined.includes('reflexology')
  ) {
    return 'massage';
  }

  if (
    combined.includes('yoga') ||
    combined.includes('йог') ||
    combined.includes('meditation') ||
    combined.includes('mindfulness') ||
    combined.includes('pranayama') ||
    combined.includes('vinyasa')
  ) {
    return 'yoga';
  }

  if (
    combined.includes('spa') ||
    combined.includes('wellness') ||
    combined.includes('sauna') ||
    combined.includes('steam') ||
    combined.includes('relaxation') ||
    combined.includes('rejuvenation')
  ) {
    return 'spa';
  }

  if (
    combined.includes('hair') ||
    combined.includes('haircut') ||
    combined.includes('barber') ||
    combined.includes('beard') ||
    combined.includes('styling') ||
    combined.includes('үс')
  ) {
    return 'hair-salon';
  }

  if (
    combined.includes('nail') ||
    combined.includes('manicure') ||
    combined.includes('pedicure') ||
    combined.includes('makeup') ||
    combined.includes('lash') ||
    combined.includes('brow') ||
    combined.includes('facial') ||
    combined.includes('skincare') ||
    combined.includes('beauty') ||
    combined.includes('сормуус') ||
    combined.includes('хөмсөг')
  ) {
    return 'nail-salon';
  }

  if (combined.includes('barber')) {
    return 'barber';
  }

  return null;
}

export function inferServiceCategoryKey(source?: ServiceTextSource | null): ServiceIntentKey {
  const texts = collectTexts(source);
  if (texts.length === 0) return 'default';

  const direct = resolveDirectType(texts);
  if (direct) return direct;

  const combined = texts.join(' ');
  const scoredTypes: Array<{ key: Exclude<ServiceIntentKey, 'default'>; score: number }> = [
    { key: 'massage', score: scoreType(combined, SERVICE_KEYWORDS.massage) },
    { key: 'spa', score: scoreType(combined, SERVICE_KEYWORDS.spa) },
    { key: 'yoga', score: scoreType(combined, SERVICE_KEYWORDS.yoga) },
    { key: 'esport', score: scoreType(combined, SERVICE_KEYWORDS.esport) },
    { key: 'gym', score: scoreType(combined, SERVICE_KEYWORDS.gym) },
    { key: 'hair-salon', score: scoreType(combined, SERVICE_KEYWORDS['hair-salon']) },
    { key: 'nail-salon', score: scoreType(combined, SERVICE_KEYWORDS['nail-salon']) },
    { key: 'barber', score: scoreType(combined, SERVICE_KEYWORDS.barber) },
  ];

  scoredTypes.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;

    const priority: Record<ServiceIntentKey, number> = {
      massage: 7,
      spa: 6,
      yoga: 5,
      esport: 5,
      gym: 4,
      'hair-salon': 3,
      'nail-salon': 2,
      barber: 1,
      default: 0,
    };

    return priority[b.key] - priority[a.key];
  });

  const best = scoredTypes[0];
  if (!best || best.score <= 0) return 'default';

  return best.key;
}

export function matchesServiceCategory(
  source: ServiceTextSource | null | undefined,
  expected: ServiceIntentKey,
): boolean {
  return inferServiceCategoryKey(source) === expected;
}
