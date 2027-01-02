import { z } from 'zod';

export const Tier = z.enum(['top', 'good', 'optional']);
export const Transport = z.enum([
  'walk', 'tuktuk', 'taxi_app', 'tuktuk_wait', 'car_day', 'car_halfday', 'operator_pickup', 'transfer',
]);
export const Category = z.enum([
  'beach', 'animals', 'nature', 'culture', 'food', 'spa', 'yoga', 'shop', 'hotel', 'airport', 'medical',
]);
const Range = z.tuple([z.number(), z.number()]);

export const Contact = z.object({
  kind: z.enum(['whatsapp', 'phone', 'telegram', 'instagram', 'site', 'email', 'gmaps']),
  value: z.string().min(1),
  label: z.string().optional(),
});

export const Photo = z.object({
  src: z.string(),
  thumb: z.string().optional(),
  author: z.string(),
  license: z.string(),
  sourceUrl: z.string(),
  provider: z.enum(['wikimedia', 'google', 'own', 'inaturalist', 'openverse']).optional(),
});

export const MenuItem = z.object({
  name: z.string(),
  nameRu: z.string().optional(),
  priceLkr: z.number(),
  note: z.string().optional(),
  stomach: z.enum(['ok', 'spicy']).optional(),
  photo: Photo.optional(),
  noPhoto: z.boolean().optional(),        // фото блюда показало бы не то, что подают
  checkedAt: z.string().optional(),
  dish: z.string().optional(),            // id из dishes.json — картинка и описание
});

export const Place = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  nameLocal: z.string().optional(),
  category: Category,
  tier: Tier,
  emoji: z.string().optional(),
  coords: z.tuple([z.number().min(5).max(10.5), z.number().min(79).max(82.5)]).nullable(),
  coordsVerified: z.boolean(),
  gmapsQuery: z.string().min(1),
  why: z.array(z.string()),
  howToGet: z.string().min(1, 'нет howToGet'),
  transport: Transport,
  travelTimeMin: z.number().optional(),
  whatToDo: z.array(z.string()),
  whenToCome: z.string(),
  costLkr: Range.optional(),
  costUsd: Range.optional(),
  costNote: z.string().optional(),
  bring: z.array(z.string()),
  pitfalls: z.array(z.string()),
  contacts: z.array(Contact),
  bookAhead: z.object({ daysBefore: z.number().int().min(0), note: z.string() }).optional(),
  messageTemplateId: z.string().optional(),
  hours: z.string().optional(),
  photos: z.array(Photo),
  sources: z.string().min(1, 'нет sources'),
  rating: z.object({ source: z.string(), value: z.number(), count: z.number().optional() }).optional(),
  tags: z.array(z.string()).optional(),
  region: z.string(),
  distanceKm: z.number().optional(),
  driveHours: z.number().optional(),
  tripType: z.enum(['walk', 'halfday', 'day', 'overnight', 'far']).optional(),
  inPlan: z.boolean(),
  photoQuery: z.string().optional(),       // свой запрос для поиска фото на Commons
  area: z.string().optional(),            // район для еды: «Мирисса», «Велигама», «Галле и Унаватуна»…
  cuisine: z.string().optional(),
  stomach: z.enum(['ok', 'check', 'spicy', 'avoid']).optional(),
  avoid: z.boolean().optional(),
  priceLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
  order: z.array(z.string()).optional(),   // что заказать — по отзывам именно об этом месте
  dishes: z.array(z.string()).optional(),  // id из dishes.json — блюда, которые здесь подают
  menu: z.array(MenuItem).optional(),
  menuNote: z.string().optional(),        // откуда и от какой даты цены
  menuUrl: z.string().optional(),         // меню на сайте кафе
  checkedAt: z.string().optional(),
});

export const DishGroup = z.enum(['breakfast', 'rice', 'street', 'sea', 'sweet', 'drink', 'cafe']);
export const Dish = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  nameLocal: z.string().min(1),               // как написано в меню
  emoji: z.string(),
  group: DishGroup,
  heat: z.number().int().min(0).max(3),       // острота: 0 — нет, 3 — очень
  stomach: z.enum(['ok', 'check', 'spicy']),
  short: z.string().min(1),
  inside: z.array(z.string()).min(1),         // что внутри
  tip: z.string(),
  photos: z.array(Photo),
});

export const Step = z.object({
  time: z.string().regex(/^\d{2}:\d{2}$/),
  placeId: z.string().optional(),
  title: z.string(),
  kind: z.enum(['move', 'activity', 'food', 'rest', 'book']),
  transport: Transport.optional(),
  durationMin: z.number().optional(),
  costLkr: Range.optional(),
  costUsd: Range.optional(),
  note: z.string().optional(),
});

export const DayPlan = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  title: z.string(),
  emoji: z.string(),
  mood: z.enum(['active', 'easy', 'rest', 'travel']),
  doorTeaser: z.string(),
  backupNote: z.string().optional(),
  weather: z.string().optional(),
  steps: z.array(Step),
});

export const Itinerary = z.object({
  id: z.string(),
  title: z.string(),
  emoji: z.string(),
  region: z.string(),
  summary: z.string(),
  days: z.array(DayPlan.omit({ date: true }).extend({ date: z.string().optional(), fromHotel: z.boolean().optional() })),
});

export const Animal = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string(),
  latin: z.string(),
  emoji: z.string(),
  group: z.enum(['mammals', 'reptiles', 'birds', 'sea', 'other']),
  family: z.enum(['squirrels', 'bats', 'primates', 'elephants', 'hoofed', 'predators', 'nocturnal', 'turtles', 'lizards', 'crocs', 'snakes', 'birds-forest', 'birds-water', 'sea', 'bugs', 'frogs']),
  where: z.array(z.string()),                 // id мест, где можно встретить
  chance: z.enum(['high', 'medium', 'low']),  // шанс увидеть в нашей поездке
  note: z.string(),
  photoQuery: z.string().optional(),
  photoSource: z.enum(['inaturalist', 'openverse', 'wikimedia']).optional(),
  photos: z.array(Photo),
});

export const MessageTemplate = z.object({
  id: z.string(),
  to: z.string(),
  lang: z.enum(['en', 'ru']),
  text: z.string(),
});

export const BudgetLine = z.object({ id: z.string(), title: z.string(), planUsd: Range });

export const Info = z.object({
  trip: z.object({
    start: z.string(),
    end: z.string(),
    travelers: z.array(z.string()),
    cashUsd: z.number(),
    lkrPerUsd: z.number(),
    uzsPerLkr: z.number(),                // курс для меню: сум за 1 рупию
    uzsRateAt: z.string(),
    timezone: z.string(),
    flights: z.array(z.string()),
    specialDays: z.array(z.object({ date: z.string(), note: z.string() })),
  }),
  rules: z.array(z.string()),
  safety: z.array(z.string()),
  dontGo: z.array(z.string()),
  blacklist: z.array(z.object({ phone: z.string(), why: z.string() })),
  emergency: z.array(z.object({ name: z.string(), phone: z.string(), note: z.string().optional() })),
  links: z.record(z.string(), z.string()),
  regions: z.array(z.string()),
  yogaTips: z.array(z.string()).optional(),
});

export type Tier = z.infer<typeof Tier>;
export type Transport = z.infer<typeof Transport>;
export type Category = z.infer<typeof Category>;
export type Contact = z.infer<typeof Contact>;
export type Photo = z.infer<typeof Photo>;
export type MenuItem = z.infer<typeof MenuItem>;
export type Place = z.infer<typeof Place>;
export type Step = z.infer<typeof Step>;
export type DayPlan = z.infer<typeof DayPlan>;
export type Itinerary = z.infer<typeof Itinerary>;
export type MessageTemplate = z.infer<typeof MessageTemplate>;
export type BudgetLine = z.infer<typeof BudgetLine>;
export type Info = z.infer<typeof Info>;
export type Dish = z.infer<typeof Dish>;
export type Animal = z.infer<typeof Animal>;
