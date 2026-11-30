import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { useTasteStore } from '../stores/taste-store';
import { useCartStore } from '../stores/cart-store';
import { useTranslation, getLocalizedDish } from '../i18n';
import { api } from '../lib/api-client';
import {
  DISH_FALLBACK_IMAGES,
  DishBadgeInput,
  formatAllergenBadges,
  formatDietaryBadges,
  getLocalDishImage,
  handleDishImageError,
} from '../lib/dish-helpers';

interface DishItem {
  id: string;
  slug: string;
  name: string;
  shortDescription?: string;
  imageUrl?: string;
  category: string;
  basePrice: number;
  preparationTimeMinutes: number;
  isVegetarianFriendly?: boolean;
  allergens?: DishBadgeInput[];
  dietaryTags?: DishBadgeInput[];
}

const FALLBACK_DISHES: DishItem[] = [
  {
    id: 'pho-bo-id',
    slug: 'pho-bo',
    name: 'Phở Bò Hà Nội',
    shortDescription: 'Bánh phở mềm cùng nước dùng hầm xương bò 12 tiếng thơm thảo mộc quế hồi.',
    imageUrl: getLocalDishImage('pho-bo'),
    category: 'NOODLE_SOUP',
    basePrice: 65000,
    preparationTimeMinutes: 15,
    isVegetarianFriendly: true,
    allergens: ['FISH', 'SOY'],
    dietaryTags: ['DAIRY_FREE'],
  },
  {
    id: 'bun-bo-hue-id',
    slug: 'bun-bo-hue',
    name: 'Bún Bò Huế Cố Đô',
    shortDescription: 'Sợi bún to đậm đà trong nước dùng cay nồng hương sả, mắm ruốc và thịt bò bắp hoa.',
    imageUrl: getLocalDishImage('bun-bo-hue'),
    category: 'NOODLE_SOUP',
    basePrice: 70000,
    preparationTimeMinutes: 18,
    isVegetarianFriendly: false,
    allergens: ['FISH', 'SHELLFISH'],
    dietaryTags: ['DAIRY_FREE'],
  },
  {
    id: 'bun-cha-id',
    slug: 'bun-cha',
    name: 'Bún Chả Hà Nội',
    shortDescription: 'Thịt heo nướng than hoa thơm lừng ăn kèm bún tươi và nước chấm chua ngọt.',
    imageUrl: getLocalDishImage('bun-cha'),
    category: 'NOODLE',
    basePrice: 60000,
    preparationTimeMinutes: 12,
    isVegetarianFriendly: true,
    allergens: ['FISH'],
    dietaryTags: ['DAIRY_FREE'],
  },
  {
    id: 'banh-mi-id',
    slug: 'banh-mi',
    name: 'Bánh Mì Kẹp Đặc Biệt',
    shortDescription: 'Vỏ bánh giòn rụm kẹp pate béo ngậy, thịt xá xíu, đồ chua giòn và sốt ớt thơm.',
    imageUrl: getLocalDishImage('banh-mi'),
    category: 'SANDWICH',
    basePrice: 35000,
    preparationTimeMinutes: 5,
    isVegetarianFriendly: true,
    allergens: ['GLUTEN', 'EGG', 'SOY'],
    dietaryTags: ['DAIRY_FREE'],
  },
  {
    id: 'com-tam-id',
    slug: 'com-tam',
    name: 'Cơm Tấm Sườn Bì Chả',
    shortDescription: 'Hạt gạo tấm dẻo thơm ăn cùng sườn cốt lết nướng mật ong, bì sợi và chả trứng hấp.',
    imageUrl: getLocalDishImage('com-tam'),
    category: 'RICE',
    basePrice: 70000,
    preparationTimeMinutes: 20,
    isVegetarianFriendly: false,
    allergens: ['FISH', 'EGG', 'SOY'],
    dietaryTags: ['DAIRY_FREE'],
  },
  {
    id: 'goi-cuon-id',
    slug: 'goi-cuon',
    name: 'Gỏi Cuốn Tôm Thịt',
    shortDescription: 'Bánh tráng dẻo cuốn tôm tươi, thịt ba chỉ, bún và rau thơm, chấm sốt tương đậu phộng.',
    imageUrl: getLocalDishImage('goi-cuon'),
    category: 'APPETIZER',
    basePrice: 50000,
    preparationTimeMinutes: 12,
    isVegetarianFriendly: true,
    allergens: ['PEANUT', 'SHELLFISH', 'SOY'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
  },
  {
    id: 'banh-xeo-id',
    slug: 'banh-xeo',
    name: 'Bánh Xèo Giòn Rụm',
    shortDescription: 'Vỏ bánh nghệ giòn tan nhân tôm thịt giá đỗ, cuốn rau sống chấm nước mắm chua ngọt.',
    imageUrl: getLocalDishImage('banh-xeo'),
    category: 'APPETIZER',
    basePrice: 65000,
    preparationTimeMinutes: 22,
    isVegetarianFriendly: true,
    allergens: ['SHELLFISH', 'FISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
  },
  {
    id: 'pho-chay-id',
    slug: 'pho-chay',
    name: 'Phở Chay Thanh Đạm',
    shortDescription: 'Nước dùng rau củ nấm hương ninh ngọt tự nhiên, bánh phở mềm cùng đậu hũ chiên và nấm tươi.',
    imageUrl: getLocalDishImage('pho-chay'),
    category: 'NOODLE_SOUP',
    basePrice: 60000,
    preparationTimeMinutes: 15,
    isVegetarianFriendly: true,
    allergens: ['SOY'],
    dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'],
  },
];

export function MenuPage() {
  const navigate = useNavigate();
  const { activeProfile } = useTasteStore();
  const addItem = useCartStore((state) => state.addItem);
  const { t, language, formatPrice } = useTranslation();
  const [quickToast, setQuickToast] = useState<string | null>(null);

  const [dishes, setDishes] = useState<DishItem[]>(FALLBACK_DISHES);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [vegetarianOnly, setVegetarianOnly] = useState(false);
  const [peanutFreeOnly, setPeanutFreeOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<'ALL' | 'UNDER_50K' | '50K_70K' | 'OVER_70K'>('ALL');

  const handleQuickAdd = (dish: DishItem) => {
    const loc = getLocalizedDish(dish.slug, dish.name, dish.shortDescription, language);
    addItem({
      dishId: dish.id,
      dishName: loc.name,
      dishSlug: dish.slug,
      quantity: 1,
      basePrice: dish.basePrice,
      currency: 'VND',
      tasteProfileCode: activeProfile?.code,
      tasteValues: activeProfile?.defaults || {},
      ingredientQuantities: {},
      substitutionIds: [],
      notes: '',
    });
    (useCartStore.getState() as { openDrawer?: () => void }).openDrawer?.();
    setQuickToast(loc.name);
    setTimeout(() => setQuickToast(null), 3500);
  };

  useEffect(() => {
    async function loadDishes() {
      setLoading(true);
      try {
        const res = await api.get<{ items: DishItem[] }>('/dishes');
        if (res.data?.items && res.data.items.length > 0) {
          setDishes(res.data.items);
        }
      } catch {
        // Resilient fallback: keep FALLBACK_DISHES
      } finally {
        setLoading(false);
      }
    }
    loadDishes();
  }, []);

  const categories = [
    { code: 'ALL', name: t.dish.categories.ALL },
    { code: 'NOODLE_SOUP', name: t.dish.categories.NOODLE_SOUP },
    { code: 'NOODLE', name: t.dish.categories.NOODLE },
    { code: 'SANDWICH', name: t.dish.categories.SANDWICH },
    { code: 'RICE', name: t.dish.categories.RICE },
    { code: 'APPETIZER', name: t.dish.categories.APPETIZER },
  ];

  const priceFilters: Array<{ key: 'ALL' | 'UNDER_50K' | '50K_70K' | 'OVER_70K'; label: string }> = [
    { key: 'ALL', label: t.dish.filters.priceAll },
    { key: 'UNDER_50K', label: t.dish.filters.priceUnder50k },
    { key: '50K_70K', label: t.dish.filters.price50kTo70k },
    { key: 'OVER_70K', label: t.dish.filters.priceOver70k },
  ];

  const filteredDishes = dishes.filter((d) => {
    if (activeCategory !== 'ALL' && d.category !== activeCategory) return false;
    const loc = getLocalizedDish(d.slug, d.name, d.shortDescription, language);
    if (
      search &&
      !d.name.toLowerCase().includes(search.toLowerCase()) &&
      !loc.name.toLowerCase().includes(search.toLowerCase()) &&
      !(loc.shortDescription || '').toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    if (vegetarianOnly) {
      const hasVegTag = formatDietaryBadges(d.dietaryTags, d.isVegetarianFriendly).some(
        (b) => b.code === 'VEGETARIAN' || b.code === 'VEGAN_OPTION'
      );
      if (!hasVegTag) return false;
    }
    if (peanutFreeOnly) {
      const hasPeanut = formatAllergenBadges(d.allergens).some((a) => a.code === 'PEANUT');
      if (hasPeanut) return false;
    }

    if (priceRange === 'UNDER_50K' && d.basePrice >= 50000) return false;
    if (priceRange === '50K_70K' && (d.basePrice < 50000 || d.basePrice > 70000)) return false;
    if (priceRange === 'OVER_70K' && d.basePrice <= 70000) return false;

    return true;
  });

  const hasActiveFilters =
    activeCategory !== 'ALL' ||
    Boolean(search) ||
    vegetarianOnly ||
    peanutFreeOnly ||
    priceRange !== 'ALL';

  const resetFilters = () => {
    setActiveCategory('ALL');
    setSearch('');
    setVegetarianOnly(false);
    setPeanutFreeOnly(false);
    setPriceRange('ALL');
  };

  const localizedProfileName =
    t.taste.presetProfiles[activeProfile?.code as keyof typeof t.taste.presetProfiles]?.name ||
    activeProfile?.name;

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1A1A1A]">
      {/* Editorial Header Banner */}
      <header className="bg-[#F3EFE6] border-b border-[#E5DFD2]">
        <div className="max-w-7xl mx-auto px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#0B3B24] mb-3">
                <span>🌿</span>
                <span>{t.nav.brandTagline}</span>
              </div>
              <h1 className="font-serif-editorial text-4xl sm:text-5xl font-medium tracking-tight text-[#1A1A1A] mb-3">
                {t.nav.menu}
              </h1>
              <p className="text-sm sm:text-base text-[#5C665E] leading-relaxed">
                {t.taste.subtitle}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
              {/* Active Taste Profile Badge */}
              {activeProfile && (
                <div className="inline-flex items-center justify-between sm:justify-start gap-2.5 rounded-full bg-white border border-[#E5DFD2] px-4 py-2 text-xs text-[#1A1A1A] shadow-2xs">
                  <span className="text-[#5C665E]">{t.dish.matchedProfile}:</span>
                  <span className="font-semibold text-[#0B3B24]">
                    {activeProfile.flag} {localizedProfileName}
                  </span>
                  <Link
                    to="/taste-profiles"
                    className="rounded-full bg-[#E8F0E8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B24] hover:bg-[#0B3B24] hover:text-[#FBF9F5] transition-colors"
                  >
                    {t.nav.changeTaste}
                  </Link>
                </div>
              )}

              {/* Pill Search Bar */}
              <div className="relative w-full sm:w-80">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[#5C665E]">
                  🔍
                </span>
                <input
                  type="text"
                  placeholder={t.common.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label={t.common.search}
                  className="w-full rounded-full bg-white border border-[#E5DFD2] pl-10 pr-9 py-2.5 text-xs sm:text-sm text-[#1A1A1A] placeholder:text-[#8A948C] shadow-2xs focus:outline-hidden focus:border-[#0B3B24] focus:ring-2 focus:ring-[#0B3B24]/15 transition-all"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label={t.common.close}
                    className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-[#F3EFE6] text-[#5C665E] hover:text-[#1A1A1A] text-xs flex items-center justify-center"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Sticky Horizontal Filter Bar */}
      <div className="sticky top-16 z-30 bg-[#FBF9F5]/95 backdrop-blur-md border-b border-[#E5DFD2]">
        <div className="max-w-7xl mx-auto px-4 py-3.5 sm:px-6 lg:px-8 space-y-3">
          {/* Row 1: Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {categories.map((cat) => {
              const isActive = activeCategory === cat.code;
              return (
                <button
                  key={cat.code}
                  type="button"
                  onClick={() => setActiveCategory(cat.code)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#0B3B24] text-[#FBF9F5] shadow-2xs'
                      : 'bg-white border border-[#E5DFD2] text-[#2C352E] hover:border-[#0B3B24]/40 hover:bg-[#F3EFE6]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          {/* Row 2: Dietary, Peanut-Free, Price Range & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVegetarianOnly((prev) => !prev)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  vegetarianOnly
                    ? 'bg-[#0B3B24] text-[#FBF9F5] shadow-2xs'
                    : 'bg-white border border-[#E5DFD2] text-[#2C352E] hover:border-[#0B3B24]/40'
                }`}
              >
                🌱 {t.dish.filters.vegetarianOnly}
              </button>

              <button
                type="button"
                onClick={() => setPeanutFreeOnly((prev) => !prev)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  peanutFreeOnly
                    ? 'bg-[#0B3B24] text-[#FBF9F5] shadow-2xs'
                    : 'bg-white border border-[#E5DFD2] text-[#2C352E] hover:border-[#0B3B24]/40'
                }`}
              >
                🥜 {language === 'vi' ? 'Không đậu phộng' : 'Peanut-Free'}
              </button>

              <span className="hidden sm:inline-block h-4 w-px bg-[#E5DFD2] mx-1" />

              {priceFilters.map((pr) => {
                const isActive = priceRange === pr.key;
                return (
                  <button
                    key={pr.key}
                    type="button"
                    onClick={() => setPriceRange(pr.key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#E8F0E8] border border-[#0B3B24] text-[#0B3B24] font-semibold'
                        : 'bg-[#F3EFE6]/70 border border-transparent text-[#5C665E] hover:border-[#E5DFD2] hover:text-[#1A1A1A]'
                    }`}
                  >
                    {pr.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 ml-auto">
              <span className="text-xs text-[#5C665E] font-medium">
                {filteredDishes.length} {t.common.items}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full border border-[#E5DFD2] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B3B24] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
                >
                  ↺ {t.taste.resetDefaults}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Editorial Grid */}
      <main className="max-w-7xl mx-auto px-4 py-10 sm:px-6 lg:px-8">
        {loading && dishes.length === 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-3xl h-96 border border-[#E5DFD2]" />
            ))}
          </div>
        ) : filteredDishes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D6CEBE] bg-white p-14 text-center my-4 shadow-2xs">
            <span className="text-4xl mb-3 block">🥗</span>
            <p className="font-serif-editorial text-2xl font-medium text-[#1A1A1A]">
              {language === 'vi' ? 'Không tìm thấy món phù hợp' : 'No matching dishes found'}
            </p>
            <p className="text-sm text-[#5C665E] mt-1.5 max-w-md mx-auto">
              {t.common.searchPlaceholder}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 rounded-full bg-[#0B3B24] px-5 py-2.5 text-xs font-semibold text-[#FBF9F5] hover:bg-[#145333] transition-colors cursor-pointer"
              >
                ↺ {t.taste.resetDefaults}
              </button>
            )}
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredDishes.map((dish) => {
              const loc = getLocalizedDish(dish.slug, dish.name, dish.shortDescription, language);
              const dietaryBadges = formatDietaryBadges(dish.dietaryTags, dish.isVegetarianFriendly);
              const allergenBadges = formatAllergenBadges(dish.allergens);
              const imageSrc =
                dish.imageUrl || getLocalDishImage(dish.slug) || DISH_FALLBACK_IMAGES[dish.slug] || '';

              return (
                <article
                  key={dish.id}
                  className="rounded-3xl bg-white border border-[#E5DFD2] overflow-hidden shadow-2xs hover:shadow-md hover:border-[#0B3B24]/30 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div>
                    <Link to={`/menu/${dish.slug}`} className="block relative aspect-[4/3] overflow-hidden bg-[#F3EFE6]">
                      <img
                        src={imageSrc}
                        alt={loc.name}
                        onError={(e) => handleDishImageError(e, dish.slug)}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-[#FBF9F5]/95 backdrop-blur-xs border border-[#E5DFD2] text-[#1A1A1A] text-[11px] font-semibold px-3 py-1 shadow-2xs">
                          ⏱ {dish.preparationTimeMinutes} {t.common.minutes}
                        </span>
                        {dietaryBadges.slice(0, 1).map((badge) => (
                          <span
                            key={badge.code}
                            className="rounded-full bg-[#0B3B24]/90 backdrop-blur-xs text-[#FBF9F5] text-[11px] font-semibold px-3 py-1 shadow-2xs"
                          >
                            {badge.icon} {badge.label}
                          </span>
                        ))}
                      </div>
                    </Link>

                    <div className="p-6 pb-4">
                      <Link to={`/menu/${dish.slug}`} className="block">
                        <h2 className="font-serif-editorial text-2xl font-medium text-[#1A1A1A] group-hover:text-[#0B3B24] transition-colors leading-snug mb-2">
                          {loc.name}
                        </h2>
                      </Link>
                      <p className="text-xs sm:text-sm text-[#5C665E] line-clamp-2 leading-relaxed">
                        {loc.shortDescription}
                      </p>

                      {(dietaryBadges.length > 1 || allergenBadges.length > 0) && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {dietaryBadges.slice(1).map((badge) => (
                            <span
                              key={badge.code}
                              className="inline-flex items-center gap-1 rounded-full bg-[#E8F0E8] border border-[#C5DEC8] px-2.5 py-0.5 text-[11px] font-medium text-[#0B3B24]"
                            >
                              {badge.icon} {badge.label}
                            </span>
                          ))}
                          {allergenBadges.map((allergen) => (
                            <span
                              key={allergen.code}
                              className="inline-flex items-center gap-1 rounded-full bg-[#FBF5E6] border border-[#E7D8B5] px-2.5 py-0.5 text-[11px] font-medium text-[#785213]"
                            >
                              ⚠️ {allergen.label}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-[#F3EFE6] flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] text-[#7A847C] block font-medium uppercase tracking-wider">
                        {t.common.price}
                      </span>
                      <span className="text-base font-bold text-[#0B3B24]">
                        {formatPrice(dish.basePrice)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Link
                        to={`/menu/${dish.slug}`}
                        className="rounded-full border border-[#0B3B24]/30 bg-white hover:bg-[#F3EFE6] text-[#0B3B24] px-3.5 py-2 text-xs font-semibold transition-colors"
                      >
                        {language === 'vi' ? 'Tùy chỉnh' : 'Customize'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(dish)}
                        className="rounded-full bg-[#0B3B24] hover:bg-[#145333] text-[#FBF9F5] px-4 py-2 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                      >
                        + {language === 'vi' ? 'Thêm' : 'Add'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Floating Quick Add Notification Toast */}
      {quickToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B3B24] text-[#FBF9F5] p-4 rounded-2xl shadow-xl border border-[#1E5B3D] max-w-sm flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-[#B7E1C4] flex items-center gap-1.5">
              <span>✓</span> {t.common.addedToCart}
            </div>
            <div className="text-xs text-[#FBF9F5] mt-0.5 line-clamp-1 font-medium">{quickToast}</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="rounded-full bg-[#FBF9F5] hover:bg-[#F3EFE6] text-[#0B3B24] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
            >
              {t.common.checkout} →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
