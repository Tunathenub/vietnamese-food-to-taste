import { useNavigate } from 'react-router';
import { useTasteStore, PRESET_PROFILES } from '../stores/taste-store';
import { useTranslation } from '../i18n';

export function TasteProfilesPage() {
  const navigate = useNavigate();
  const { activeProfile, setActiveProfile, personalPreferences, setPreference, resetPreferences } =
    useTasteStore();
  const { t, setLanguage } = useTranslation();

  const attributeLabels: Record<string, { label: string; icon: string }> = {
    spice_level: { label: t.taste.attributes.spice_level.name, icon: '🌶️' },
    sweetness: { label: t.taste.attributes.sweetness.name, icon: '🍯' },
    sourness: { label: t.taste.attributes.sourness.name, icon: '🍋' },
    fish_sauce_intensity: { label: t.taste.attributes.fish_sauce_intensity.name, icon: '🐟' },
    herb_intensity: { label: t.taste.attributes.herb_intensity.name, icon: '🌿' },
    oil_richness: { label: t.taste.attributes.oil_richness.name, icon: '🥑' },
  };

  const handleApply = (profileCode: string) => {
    setActiveProfile(profileCode);
    if (profileCode === 'KR_INSPIRED') setLanguage('ko');
    else if (profileCode === 'JP_DELICATE') setLanguage('ja');
    else if (profileCode === 'WESTERN_MILD' || profileCode === 'FR_BALANCED') setLanguage('en');
    else if (profileCode === 'AUTHENTIC_VN') setLanguage('vi');

    navigate('/menu');
  };

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1A1D1A] flex flex-col">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12 flex-1 w-full">
        <div className="max-w-3xl mb-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0E8] px-3.5 py-1 text-xs font-semibold text-[#0B3B24] mb-4 border border-[#0B3B24]/10">
            <span>🌿</span>
            <span>{t.taste.aiCustomTag}</span>
          </span>
          <h1 className="font-serif-editorial text-3xl sm:text-5xl font-medium text-[#1A1D1A] tracking-tight leading-tight">
            {t.taste.title}
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#4B554D] leading-relaxed">
            {t.taste.subtitle}
          </p>
        </div>

        {/* Profiles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
          {PRESET_PROFILES.map((p) => {
            const isSelected = activeProfile.code === p.code;
            const locProfile =
              t.taste.presetProfiles[p.code as keyof typeof t.taste.presetProfiles];
            const displayName = locProfile?.name || p.name;
            const displayDesc = locProfile?.description || p.description;

            return (
              <div
                key={p.code}
                className={`rounded-3xl bg-white p-6 sm:p-7 border transition-all flex flex-col ${
                  isSelected
                    ? 'border-[#0B3B24] ring-2 ring-[#0B3B24] shadow-sm'
                    : 'border-[#E5DFD2] hover:border-[#0B3B24]/45'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F3EFE6] border border-[#E5DFD2] text-3xl">
                      {p.flag}
                    </span>
                    <div>
                      <h2 className="font-serif-editorial text-xl sm:text-2xl font-medium text-[#1A1D1A] leading-tight">
                        {displayName}
                      </h2>
                      <span className="text-xs text-[#6B726C] font-medium">({p.dialCode})</span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="shrink-0 rounded-full bg-[#E8F0E8] text-[#0B3B24] border border-[#0B3B24]/20 text-xs font-bold px-3 py-1">
                      {t.taste.activeBadge}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-[#4B554D] mb-6 leading-relaxed flex-1">
                  {displayDesc}
                </p>

                {/* Attribute Bars */}
                <div className="space-y-3 mb-6 bg-[#FBF9F5] rounded-2xl p-4 border border-[#E5DFD2]">
                  {Object.entries(p.defaults).map(([attrKey, val]) => {
                    const meta = attributeLabels[attrKey] ?? { label: attrKey, icon: '•' };
                    return (
                      <div key={attrKey} className="text-xs">
                        <div className="flex justify-between font-medium text-[#1A1D1A] mb-1.5">
                          <span>
                            {meta.icon} {meta.label}
                          </span>
                          <span className="font-bold text-[#0B3B24]">{val}/5</span>
                        </div>
                        <div className="w-full bg-[#E5DFD2] h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#0B3B24] h-2 rounded-full transition-all duration-300"
                            style={{ width: `${(val / 5) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => handleApply(p.code)}
                  className={`w-full py-3.5 px-6 rounded-full font-semibold text-xs sm:text-sm transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#0B3B24] text-[#FBF9F5] hover:bg-[#082D1B]'
                      : 'bg-[#F3EFE6] text-[#1A1D1A] border border-[#E5DFD2] hover:bg-[#E8F0E8] hover:text-[#0B3B24] hover:border-[#0B3B24]/30'
                  }`}
                >
                  {isSelected ? `✓ ${t.taste.applyProfile}` : `${t.common.confirm}: ${displayName}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Fine-tune Personal Preferences */}
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#E5DFD2]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 pb-5 border-b border-[#E5DFD2]">
            <div>
              <h3 className="font-serif-editorial text-2xl font-medium text-[#1A1D1A]">
                {t.dish.customizationTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[#4B554D] mt-1">
                {t.dish.customizationSubtitle}
              </p>
            </div>
            {Object.keys(personalPreferences).length > 0 && (
              <button
                type="button"
                onClick={resetPreferences}
                className="mt-3 sm:mt-0 inline-flex items-center gap-1 rounded-full border border-[#C84B24]/30 bg-[#C84B24]/5 px-4 py-1.5 text-xs font-semibold text-[#C84B24] hover:bg-[#C84B24]/10 transition-colors cursor-pointer"
              >
                {t.taste.resetDefaults} ↺
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Object.entries(attributeLabels).map(([attrKey, meta]) => {
              const currentValue =
                personalPreferences[attrKey] !== undefined
                  ? personalPreferences[attrKey]
                  : activeProfile.defaults[attrKey] ?? 2;

              return (
                <div
                  key={attrKey}
                  className="rounded-2xl bg-[#FBF9F5] p-4 border border-[#E5DFD2]"
                >
                  <div className="flex justify-between items-center mb-3 gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-[#1A1D1A]">
                      {meta.icon} {meta.label}
                    </span>
                    <span className="shrink-0 text-xs font-bold text-[#0B3B24] bg-[#E8F0E8] px-2.5 py-0.5 rounded-full border border-[#0B3B24]/15">
                      {currentValue} / 5
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="5"
                    step="1"
                    value={currentValue}
                    onChange={(e) => setPreference(attrKey, parseInt(e.target.value, 10))}
                    className="w-full accent-[#0B3B24] cursor-pointer"
                  />
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={() => navigate('/menu')}
              className="rounded-full bg-[#0B3B24] px-8 py-3.5 text-xs sm:text-sm font-semibold text-[#FBF9F5] hover:bg-[#082D1B] transition-colors cursor-pointer"
            >
              {t.common.confirm} & {t.nav.menu} →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
