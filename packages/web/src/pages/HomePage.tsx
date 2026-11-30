import { Link } from 'react-router';
import { useTasteStore, PRESET_PROFILES } from '../stores/taste-store';
import { useTranslation, getLocalizedDish } from '../i18n';
import { handleDishImageError, getLocalDishImage } from '../lib/dish-helpers';

export function HomePage() {
  const { activeProfile, setActiveProfile } = useTasteStore();
  const { t, language, formatPrice } = useTranslation();

  const signatureDishes = [
    { slug: 'pho-bo', basePrice: 65000, image: getLocalDishImage('pho-bo'), category: t.dish.categories.NOODLE_SOUP },
    { slug: 'bun-cha', basePrice: 60000, image: getLocalDishImage('bun-cha'), category: t.dish.categories.NOODLE },
    { slug: 'banh-mi', basePrice: 35000, image: getLocalDishImage('banh-mi'), category: t.dish.categories.SANDWICH },
    { slug: 'goi-cuon', basePrice: 45000, image: getLocalDishImage('goi-cuon'), category: t.dish.categories.APPETIZER },
  ];

  const localizedActiveName =
    t.taste.presetProfiles[activeProfile?.code as keyof typeof t.taste.presetProfiles]?.name ||
    activeProfile?.name.split(' (')[0];

  const phoInfo = getLocalizedDish('pho-bo', 'Phở Bò Hà Nội', '', language);
  const bunChaInfo = getLocalizedDish('bun-cha', 'Bún Chả Hà Nội', '', language);
  const goiCuonInfo = getLocalizedDish('goi-cuon', 'Gỏi Cuốn Tôm Thịt', '', language);

  const craftSteps = [
    {
      step: '01',
      title: t.taste.title,
      desc: t.taste.aiCustomTag,
      icon: activeProfile.flag || '🌏',
    },
    {
      step: '02',
      title: t.dish.customizationTitle,
      desc: t.dish.customizationSubtitle,
      icon: '🌿',
    },
    {
      step: '03',
      title: t.checkout.fulfillmentTitle,
      desc: t.checkout.subtitle,
      icon: '🥢',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1A1D1A] flex flex-col">
      {/* Asymmetric Split Hero */}
      <section className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-14 sm:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column */}
          <div className="lg:col-span-6 flex flex-col items-start">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#E8F0E8] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-[#0B3B24] mb-6 border border-[#0B3B24]/10">
              <span>🌿</span>
              <span>{t.nav.brandTagline}</span>
            </div>

            <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-medium tracking-tight leading-[1.08] text-[#1A1D1A] mb-5">
              {t.taste.title}{' '}
              <span className="italic text-[#0B3B24] block mt-1">
                {t.dish.customizedForYou}
              </span>
            </h1>

            <p className="max-w-xl text-sm sm:text-base text-[#4B554D] leading-relaxed mb-8">
              {t.taste.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3.5">
              <Link
                to="/taste-profiles"
                className="inline-flex items-center gap-2 rounded-full bg-[#0B3B24] px-7 py-3.5 text-sm font-semibold text-[#FBF9F5] hover:bg-[#082D1B] transition-colors shadow-sm"
              >
                <span>{activeProfile.flag}</span>
                <span>{t.taste.applyProfile}</span>
                <span className="text-[#E8F0E8]/80 font-normal">({localizedActiveName})</span>
              </Link>
              <Link
                to="/menu"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0B3B24]/25 bg-white px-7 py-3.5 text-sm font-semibold text-[#0B3B24] hover:bg-[#E8F0E8]/60 transition-colors"
              >
                <span>{t.cart.exploreMenu}</span>
                <span>→</span>
              </Link>
            </div>
          </div>

          {/* Right Column: 3-Photo Asymmetric Food Collage */}
          <div className="lg:col-span-6">
            <div className="grid grid-cols-12 gap-3.5 sm:gap-4">
              {/* Tall primary dish card */}
              <Link
                to="/menu/pho-bo"
                className="group col-span-7 relative overflow-hidden rounded-3xl border border-[#E5DFD2] bg-[#F3EFE6] aspect-[4/5]"
              >
                <img
                  src={getLocalDishImage('pho-bo')}
                  alt={phoInfo.name}
                  onError={(e) => handleDishImageError(e, 'pho-bo')}
                  className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1A1D1A]/75 via-[#1A1D1A]/20 to-transparent p-4 sm:p-5">
                  <span className="inline-block rounded-full bg-[#FBF9F5]/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#0B3B24] mb-1.5">
                    {t.dish.categories.NOODLE_SOUP}
                  </span>
                  <div className="font-serif-editorial text-lg sm:text-xl font-medium text-[#FBF9F5] leading-tight">
                    {phoInfo.name}
                  </div>
                </div>
              </Link>

              {/* Stacked secondary dishes */}
              <div className="col-span-5 flex flex-col gap-3.5 sm:gap-4">
                <Link
                  to="/menu/bun-cha"
                  className="group relative flex-1 overflow-hidden rounded-3xl border border-[#E5DFD2] bg-[#F3EFE6] min-h-[150px]"
                >
                  <img
                    src={getLocalDishImage('bun-cha')}
                    alt={bunChaInfo.name}
                    onError={(e) => handleDishImageError(e, 'bun-cha')}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1A1D1A]/75 via-[#1A1D1A]/15 to-transparent p-3.5">
                    <div className="font-serif-editorial text-sm sm:text-base font-medium text-[#FBF9F5] leading-tight">
                      {bunChaInfo.name}
                    </div>
                  </div>
                </Link>

                <Link
                  to="/menu/goi-cuon"
                  className="group relative flex-1 overflow-hidden rounded-3xl border border-[#E5DFD2] bg-[#F3EFE6] min-h-[150px]"
                >
                  <img
                    src={getLocalDishImage('goi-cuon')}
                    alt={goiCuonInfo.name}
                    onError={(e) => handleDishImageError(e, 'goi-cuon')}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1A1D1A]/75 via-[#1A1D1A]/15 to-transparent p-3.5">
                    <div className="font-serif-editorial text-sm sm:text-base font-medium text-[#FBF9F5] leading-tight">
                      {goiCuonInfo.name}
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5-Country Palate Discovery Strip */}
      <section className="border-y border-[#E5DFD2] bg-[#F3EFE6]/55 py-12 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0B3B24]">
                {t.taste.aiCustomTag}
              </span>
              <h2 className="font-serif-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1A] mt-1">
                {t.taste.title}
              </h2>
            </div>
            <Link
              to="/taste-profiles"
              className="text-xs sm:text-sm font-semibold text-[#0B3B24] hover:underline self-start sm:self-auto"
            >
              {t.nav.changeTaste} →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {PRESET_PROFILES.map((profile) => {
              const isSelected = activeProfile.code === profile.code;
              const locProfile =
                t.taste.presetProfiles[profile.code as keyof typeof t.taste.presetProfiles];
              const displayName = locProfile?.name || profile.name.split(' (')[0];

              return (
                <button
                  key={profile.code}
                  type="button"
                  onClick={() => setActiveProfile(profile.code)}
                  className={`rounded-2xl border p-4 text-left transition-all flex flex-col justify-between gap-3 cursor-pointer ${
                    isSelected
                      ? 'border-[#0B3B24] bg-[#E8F0E8] ring-1 ring-[#0B3B24]'
                      : 'border-[#E5DFD2] bg-[#FBF9F5] hover:border-[#0B3B24]/45 hover:bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-3xl leading-none">{profile.flag}</span>
                    {isSelected && (
                      <span className="rounded-full bg-[#0B3B24] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FBF9F5]">
                        {t.taste.activeBadge}
                      </span>
                    )}
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-[#1A1D1A] leading-snug">
                      {displayName}
                    </div>
                    <div className="mt-1 text-[11px] text-[#4B554D] line-clamp-2 leading-relaxed">
                      {locProfile?.description || profile.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4-Dish Editorial Signature Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0B3B24]">
                {t.dish.customizedForYou}
              </span>
              <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium text-[#1A1D1A] mt-1">
                {t.nav.menu}
              </h2>
            </div>
            <Link
              to="/menu"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5DFD2] bg-white px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#0B3B24] hover:border-[#0B3B24]/40 hover:bg-[#E8F0E8]/50 transition-colors self-start sm:self-auto"
            >
              <span>{t.common.all} {t.nav.menu}</span>
              <span>→</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {signatureDishes.map((item) => {
              const loc = getLocalizedDish(item.slug, item.slug, '', language);
              return (
                <Link
                  key={item.slug}
                  to={`/menu/${item.slug}`}
                  className="group flex flex-col rounded-3xl bg-white border border-[#E5DFD2] overflow-hidden hover:border-[#0B3B24]/45 hover:shadow-md transition-all duration-300"
                >
                  <div className="aspect-4/3 overflow-hidden relative bg-[#F3EFE6]">
                    <img
                      src={item.image}
                      alt={loc.name}
                      onError={(e) => handleDishImageError(e, item.slug)}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 rounded-full bg-[#FBF9F5]/95 backdrop-blur-xs px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#0B3B24] border border-[#E5DFD2]">
                      {item.category}
                    </div>
                  </div>

                  <div className="p-5 flex flex-col flex-grow">
                    <h3 className="font-serif-editorial text-xl font-medium text-[#1A1D1A] mb-1.5 group-hover:text-[#0B3B24] transition-colors">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-[#4B554D] mb-5 flex-grow line-clamp-2 leading-relaxed">
                      {loc.shortDescription}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-4 border-t border-[#E5DFD2]/80 mt-auto">
                      <span className="font-bold text-sm text-[#1A1D1A]">
                        {formatPrice(item.basePrice)}
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#0B3B24]/20 bg-[#FBF9F5] px-3.5 py-1.5 text-xs font-semibold text-[#0B3B24] group-hover:bg-[#0B3B24] group-hover:text-[#FBF9F5] transition-colors">
                        Customize →
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Deep Forest Green 3-Step Craft Band */}
      <section className="bg-[#0B3B24] text-[#FBF9F5] py-16 px-4 sm:px-6 lg:px-8 mt-auto">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl mb-10">
            <span className="inline-block rounded-full bg-[#FBF9F5]/10 border border-[#FBF9F5]/20 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#E8F0E8] mb-4">
              {t.nav.brandName}
            </span>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-medium tracking-tight text-[#FBF9F5]">
              Freshly Crafted to Your Palate
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {craftSteps.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-[#FBF9F5]/15 bg-[#FBF9F5]/5 p-6 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#E8F0E8] text-xs font-bold text-[#0B3B24]">
                    {item.step}
                  </span>
                  <span className="text-2xl leading-none">{item.icon}</span>
                </div>
                <div>
                  <h3 className="font-serif-editorial text-xl font-medium text-[#FBF9F5] mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#E8F0E8]/80 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
