import type { SyntheticEvent } from 'react';

export type DishBadgeInput = string | { code: string; name?: string };

export const DISH_FALLBACK_IMAGES: Record<string, string> = {
  'pho-bo': 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=800',
  'bun-bo-hue': 'https://images.unsplash.com/photo-1555126634-323283e090fa?w=800',
  'bun-cha': 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=800',
  'banh-mi': 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?w=800',
  'com-tam': 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800',
  'goi-cuon': 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=800',
  'banh-xeo': 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800',
  'pho-chay': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800',
};

export function getLocalDishImage(slug: string): string {
  return `/images/dishes/${slug.replace(/-/g, '_')}.jpg`;
}

const DEFAULT_DISH_SVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect width="600" height="400" fill="#fff7ed"/><text x="50%" y="46%" dominant-baseline="middle" text-anchor="middle" font-size="64">🍜</text><text x="50%" y="66%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="20" fill="#9a3412">VietnameseTaste</text></svg>'
  );

/**
 * Safely falls back from missing local `/images/dishes/<slug>.<ext>` files
 * to curated remote URL, then to an inline SVG placeholder without error loops.
 */
export function handleDishImageError(e: SyntheticEvent<HTMLImageElement>, slug?: string): void {
  const img = e.currentTarget;
  const fallbackUrl = slug ? DISH_FALLBACK_IMAGES[slug] : undefined;
  const currentSrc = img.getAttribute('src') || '';

  if (fallbackUrl && currentSrc !== fallbackUrl && img.dataset.fallbackStage !== 'remote') {
    img.dataset.fallbackStage = 'remote';
    img.src = fallbackUrl;
    return;
  }

  img.onerror = null;
  img.src = DEFAULT_DISH_SVG;
}

const ALLERGEN_LABELS: Record<string, string> = {
  PEANUT: 'Peanut',
  SHELLFISH: 'Shellfish',
  GLUTEN: 'Gluten',
  EGG: 'Egg',
  SOY: 'Soy',
  FISH: 'Fish Sauce',
  DAIRY: 'Dairy',
};

const DIETARY_LABELS: Record<string, { icon: string; label: string }> = {
  VEGETARIAN: { icon: '🌱', label: 'Vegetarian' },
  VEGAN_OPTION: { icon: '🌿', label: 'Vegan Option' },
  GLUTEN_FREE_OPTION: { icon: '🌾', label: 'Gluten-Free Option' },
  DAIRY_FREE: { icon: '🥛', label: 'Dairy-Free' },
};

function extractBadgeCode(item: DishBadgeInput): { code: string; name?: string } {
  if (typeof item === 'string') {
    return { code: item.toUpperCase() };
  }
  return { code: String(item.code || '').toUpperCase(), name: item.name };
}

export function formatAllergenBadges(
  allergens?: DishBadgeInput[]
): Array<{ code: string; label: string }> {
  if (!allergens || allergens.length === 0) return [];
  const seen = new Set<string>();
  const result: Array<{ code: string; label: string }> = [];

  for (const item of allergens) {
    const { code, name } = extractBadgeCode(item);
    if (!code || seen.has(code)) continue;
    seen.add(code);
    result.push({
      code,
      label: ALLERGEN_LABELS[code] || name || code,
    });
  }
  return result;
}

export function formatDietaryBadges(
  dietaryTags?: DishBadgeInput[],
  isVegetarianFriendly?: boolean
): Array<{ code: string; icon: string; label: string }> {
  const seen = new Set<string>();
  const result: Array<{ code: string; icon: string; label: string }> = [];

  if (isVegetarianFriendly) {
    seen.add('VEGETARIAN');
    result.push({ code: 'VEGETARIAN', icon: '🌱', label: 'Vegetarian' });
  }

  if (dietaryTags && dietaryTags.length > 0) {
    for (const item of dietaryTags) {
      const { code, name } = extractBadgeCode(item);
      if (!code || seen.has(code)) continue;
      seen.add(code);
      const meta = DIETARY_LABELS[code];
      result.push({
        code,
        icon: meta?.icon ?? '🥗',
        label: meta?.label ?? name ?? code,
      });
    }
  }

  return result;
}
