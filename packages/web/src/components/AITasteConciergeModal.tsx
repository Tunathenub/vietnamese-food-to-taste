import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { useCartStore } from '../stores/cart-store';
import { useLanguageStore, formatPrice } from '../i18n';
import { api } from '../lib/api-client';
import { getLocalDishImage, handleDishImageError } from '../lib/dish-helpers';

const MAX_PROMPT_LENGTH = 300;
const MIN_PROMPT_LENGTH = 2;

export type RejectionReason = 'INVALID_INPUT' | 'OFF_TOPIC' | 'PROMPT_INJECTION';

export interface TasteConciergeResult {
  rejected?: boolean;
  rejectionReason?: RejectionReason;
  reply: string;
  recommendedDish: {
    dishSlug: string;
    dishName: string;
    basePrice: number;
    reason: string;
  } | null;
  customization: {
    tasteValues: Record<string, number>;
    ingredientQuantities: Record<string, number>;
    substitutionIds: string[];
    specialNotes: string;
  } | null;
  quickAction: {
    label: string;
    action: 'ADD_TO_CART';
  } | null;
}

function getConciergeCopy(language: string) {
  switch (language) {
    case 'en':
      return {
        guardrailHeader: 'Outside Culinary Scope',
        guardrailBadge: 'Culinary Assistant Only',
        guardrailHint:
          'Tip: Pick one of the suggestion chips above or describe a dish, spice level, herbs, or dietary preference (e.g., no cilantro, keto, vegetarian).',
        validationEmpty: 'Please enter a dish or flavor preference first.',
        validationTooShort: 'Please enter at least 2 characters describing your taste or dish.',
        validationTooLong: `Prompt is too long (maximum ${MAX_PROMPT_LENGTH} characters).`,
        validationInvalidSpam:
          'Please describe a dish, flavor, or dietary preference using words (avoid symbols or repeated characters only).',
        inputHelper: 'Describe dishes, spice level, or ingredients to avoid',
      };
    case 'ko':
      return {
        guardrailHeader: '음식 추천 범위 외 문의',
        guardrailBadge: '미식 상담 전용',
        guardrailHint:
          '팁: 위의 추천 칩을 선택하거나 원하시는 요리, 맵기, 향신료, 식단 조건(예: 고수 빼고, 채식, 저당)을 입력해 주세요.',
        validationEmpty: '원하시는 요리나 입맛을 입력해 주세요.',
        validationTooShort: '최소 2자 이상으로 요리나 취향을 입력해 주세요.',
        validationTooLong: `입력 내용이 너무 깁니다 (최대 ${MAX_PROMPT_LENGTH}자).`,
        validationInvalidSpam: '기호나 반복 문자 대신 음식 또는 입맛 설명을 입력해 주세요.',
        inputHelper: '원하는 요리, 맵기, 빼고 싶은 재료를 알려주세요',
      };
    case 'ja':
      return {
        guardrailHeader: '料理相談の範囲外です',
        guardrailBadge: '料理案内専用',
        guardrailHint:
          'ヒント：上のクイック提案を選ぶか、ご希望の料理・辛さ・パクチー抜き・食事制限などを入力してください。',
        validationEmpty: 'ご希望の料理や味の好みを入力してください。',
        validationTooShort: '2文字以上で料理や味の好みを入力してください。',
        validationTooLong: `文字数が上限（${MAX_PROMPT_LENGTH}文字）を超えています。`,
        validationInvalidSpam: '記号や同じ文字の連続ではなく、料理や味の好みを入力してください。',
        inputHelper: '料理名・辛さ・苦手な食材などを入力',
      };
    case 'zh':
      return {
        guardrailHeader: '超出美食推荐范围',
        guardrailBadge: '仅限美食推荐',
        guardrailHint:
          '提示：您可以点击上方的快捷建议，或描述想吃的菜品、辣度、忌口或饮食偏好（如：不要香菜、少糖、素食）。',
        validationEmpty: '请先输入想吃的菜品或口味偏好。',
        validationTooShort: '请至少输入 2 个字符来描述您的口味或菜品需求。',
        validationTooLong: `输入内容过长（最多 ${MAX_PROMPT_LENGTH} 个字符）。`,
        validationInvalidSpam: '请用文字描述菜品或口味偏好，不要仅输入符号或重复字符。',
        inputHelper: '描述想吃的菜品、辣度或忌口要求',
      };
    default:
      return {
        guardrailHeader: 'Ngoài phạm vi tư vấn ẩm thực',
        guardrailBadge: 'Chỉ hỗ trợ món ăn & khẩu vị',
        guardrailHint:
          'Gợi ý: Bạn hãy chọn một thẻ gợi ý nhanh ở trên hoặc mô tả món ăn, độ cay, gia vị hay chế độ ăn (ví dụ: không ngò gai, ít ngọt, ăn chay) nhé.',
        validationEmpty: 'Vui lòng nhập món ăn hoặc khẩu vị bạn muốn tìm.',
        validationTooShort: 'Vui lòng nhập ít nhất 2 ký tự mô tả khẩu vị hoặc món ăn bạn mong muốn.',
        validationTooLong: `Nội dung quá dài (tối đa ${MAX_PROMPT_LENGTH} ký tự). Vui lòng rút gọn lại nhé.`,
        validationInvalidSpam:
          'Vui lòng nhập mô tả món ăn hoặc khẩu vị hợp lệ (không chỉ gồm ký tự đặc biệt hoặc ký tự lặp lại).',
        inputHelper: 'Mô tả món ăn, độ cay hoặc gia vị muốn kiêng',
      };
  }
}

function validateConciergePrompt(rawPrompt: string, language: string): string | null {
  const copy = getConciergeCopy(language);
  const trimmed = rawPrompt.trim();

  if (!trimmed) {
    return copy.validationEmpty;
  }
  if (trimmed.length < MIN_PROMPT_LENGTH) {
    return copy.validationTooShort;
  }
  if (trimmed.length > MAX_PROMPT_LENGTH) {
    return copy.validationTooLong;
  }
  if (!/[\p{L}]/u.test(trimmed) || /^(.)\1+$/u.test(trimmed)) {
    return copy.validationInvalidSpam;
  }
  return null;
}

const SUGGESTION_CHIPS = [
  '🌶️ Thèm cay nồng Tứ Xuyên, không ngò gai',
  '🍜 Phở bò tái lăn nhiều hành, ít mặn',
  '🥗 Bún chả chay đậu phụ, thanh đạm',
  '🥩 High-protein, không hành tỏi',
];

export interface AITasteConciergeModalProps {
  defaultOpen?: boolean;
}

export function AITasteConciergeModal({ defaultOpen = false }: AITasteConciergeModalProps = {}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [result, setResult] = useState<TasteConciergeResult | null>(null);
  const [addedToast, setAddedToast] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const navigate = useNavigate();
  const language = useLanguageStore((state) => state.language);
  const addItem = useCartStore((state) => state.addItem);
  const inputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);
  const copy = getConciergeCopy(language);

  // Close with Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen]);

  // Focus input on modal open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
    }
  }, [isOpen]);

  const handleSearch = async (userPrompt: string) => {
    const trimmed = userPrompt.trim();
    const clientValidationError = validateConciergePrompt(trimmed, language);
    if (clientValidationError) {
      setValidationError(clientValidationError);
      setError(null);
      return;
    }

    setValidationError(null);
    setLoading(true);
    setError(null);
    setAddedToast(false);

    try {
      const res = await api.post<TasteConciergeResult>('/ai/concierge', {
        prompt: trimmed,
        language,
      });

      if (res.error) {
        throw new Error(res.error.message || 'Không thể tạo gợi ý món ăn vào lúc này.');
      }

      const payload = (res.data || res) as any;
      const data: TasteConciergeResult | null =
        payload && (payload.recommendedDish !== undefined || payload.rejected !== undefined || typeof payload.reply === 'string')
          ? payload
          : payload?.data || null;

      if (data && (data.recommendedDish || data.rejected === true || typeof data.reply === 'string')) {
        setResult(data);
      } else {
        throw new Error('Không thể tạo gợi ý món ăn vào lúc này.');
      }
    } catch (err: any) {
      setError(err?.message || 'Đã có lỗi xảy ra khi kết nối tới Trợ lý AI. Vui lòng thử lại!');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    handleSearch(prompt);
  };

  const handleChipClick = (chipText: string) => {
    setPrompt(chipText);
    setValidationError(null);
    handleSearch(chipText);
  };

  const handleVoiceInput = () => {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert('Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói Web Speech.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = language === 'en' ? 'en-US' : 'vi-VN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setPrompt(transcript);
          handleSearch(transcript);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleAddToCart = () => {
    if (!result || result.rejected || !result.recommendedDish) return;

    const { recommendedDish, customization } = result;
    const dishSlug = recommendedDish.dishSlug;
    const dishId = `${dishSlug}-id`;

    addItem({
      dishId,
      dishName: recommendedDish.dishName,
      dishSlug,
      quantity: 1,
      basePrice: recommendedDish.basePrice,
      currency: 'VND',
      tasteProfileCode: 'AI_CUSTOM',
      tasteValues: customization?.tasteValues || {},
      ingredientQuantities: customization?.ingredientQuantities || {},
      substitutionIds: customization?.substitutionIds || [],
      notes: customization?.specialNotes || 'Tùy biến bởi AI Taste Concierge',
    });

    setAddedToast(true);
  };

  const handleViewCart = () => {
    setIsOpen(false);
    navigate('/cart');
  };

  const renderTasteSummaryTags = (customization: TasteConciergeResult['customization']) => {
    if (!customization) return null;
    const tags: { label: string; bg: string; text: string; icon: string }[] = [];
    const tv = customization.tasteValues || {};

    if (tv.spice_level !== undefined) {
      tags.push({
        label: tv.spice_level === 0 ? 'Không cay' : `Cay cấp ${tv.spice_level}/5`,
        bg: tv.spice_level >= 4 ? 'bg-red-50 border-red-200' : 'bg-orange-50 border-orange-200',
        text: tv.spice_level >= 4 ? 'text-red-700' : 'text-orange-700',
        icon: '🌶️',
      });
    }

    if (tv.herb_intensity !== undefined) {
      tags.push({
        label: tv.herb_intensity === 0 ? 'Rau thơm: Không ngò gai' : `Rau thơm: Cấp ${tv.herb_intensity}/5`,
        bg: tv.herb_intensity === 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200',
        text: tv.herb_intensity === 0 ? 'text-amber-800' : 'text-emerald-700',
        icon: '🌿',
      });
    }

    if (tv.sweetness !== undefined) {
      tags.push({
        label: tv.sweetness <= 1 ? 'Ít ngọt (Keto)' : `Ngọt: Cấp ${tv.sweetness}/5`,
        bg: 'bg-yellow-50 border-yellow-200',
        text: 'text-yellow-800',
        icon: '🍯',
      });
    }

    if (tv.fish_sauce_intensity !== undefined) {
      tags.push({
        label: tv.fish_sauce_intensity === 0 ? 'Không nước mắm' : `Độ đậm mắm: Cấp ${tv.fish_sauce_intensity}/5`,
        bg: 'bg-blue-50 border-blue-200',
        text: 'text-blue-700',
        icon: '🐟',
      });
    }

    if (customization.substitutionIds && customization.substitutionIds.length > 0) {
      tags.push({
        label: 'Đổi đậu phụ chay',
        bg: 'bg-teal-50 border-teal-200',
        text: 'text-teal-700',
        icon: '🌱',
      });
    }

    if (customization.specialNotes) {
      tags.push({
        label: customization.specialNotes,
        bg: 'bg-purple-50 border-purple-200',
        text: 'text-purple-700',
        icon: '✨',
      });
    }

    return (
      <div className="flex flex-wrap gap-1.5 mt-2">
        {tags.map((tag, idx) => (
          <span
            key={idx}
            className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border font-medium ${tag.bg} ${tag.text}`}
          >
            <span>{tag.icon}</span>
            <span>{tag.label}</span>
          </span>
        ))}
      </div>
    );
  };

  return (
    <>
      {/* ── Global Floating Action Button ── */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-6 right-6 z-40 group flex items-center gap-2.5 px-5 py-3 rounded-full shadow-xl bg-[#0B3B24] hover:bg-[#072A19] text-[#FBF9F5] font-bold text-xs sm:text-sm hover:-translate-y-0.5 active:scale-95 transition-all duration-200 cursor-pointer border border-[#1E5C3B] backdrop-blur-xs"
        aria-label="✨ Trợ Lý Gu Ẩm Thực (AI Taste Concierge)"
      >
        <span className="relative flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#D4F06D] opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D4F06D]"></span>
        </span>
        <span className="tracking-wide">Trợ Lý Gu Ẩm Thực (AI Taste Concierge)</span>
      </button>

      {/* ── Concierge Modal Dialog ── */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1410]/60 backdrop-blur-sm p-4 overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="concierge-modal-title"
        >
          <div className="bg-[#FBF9F5] rounded-3xl shadow-2xl border border-[#E5DFD2] w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] my-auto">
            {/* Header */}
            <div className="relative bg-[#0B3B24] text-[#FBF9F5] p-5 sm:p-6 border-b border-[#175A39]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#D4F06D]/15 border border-[#D4F06D]/30 text-xs font-semibold mb-2.5 text-[#D4F06D]">
                    <span>✨</span>
                    <span>AI-Powered Palate Personalization</span>
                  </div>
                  <h2
                    id="concierge-modal-title"
                    className="font-serif-editorial text-xl sm:text-2xl font-medium tracking-tight text-[#FBF9F5]"
                  >
                    ✨ Trợ Lý Gu Ẩm Thực Thông Minh (AI Taste Concierge)
                  </h2>
                  <p className="text-xs sm:text-sm text-[#CBE0D2] mt-1.5 leading-relaxed">
                    Nói cho AI biết bạn muốn ăn gì hoặc kiêng gì, AI sẽ chọn món &amp; tự động nêm nếm chuẩn gu của bạn!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="rounded-full p-2 text-[#CBE0D2] hover:text-white hover:bg-white/10 transition cursor-pointer"
                  aria-label="Đóng"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {/* Quick Prompt Suggestion Chips */}
              <div>
                <p className="text-[11px] font-bold text-[#5F665E] uppercase tracking-wider mb-2">
                  Gợi ý nhanh cho du khách &amp; tín đồ ẩm thực:
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTION_CHIPS.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleChipClick(chip)}
                      className="text-xs px-3.5 py-1.5 rounded-full border border-[#E5DFD2] bg-[#F3EFE6] text-[#1A1D1A] hover:bg-[#E8F0E8] hover:border-[#0B3B24]/40 hover:text-[#0B3B24] transition cursor-pointer font-medium text-left"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Bar */}
              <form onSubmit={handleSubmit} className="relative">
                <div className="relative flex items-center">
                  <input
                    ref={inputRef}
                    type="text"
                    value={prompt}
                    maxLength={MAX_PROMPT_LENGTH}
                    onChange={(e) => {
                      setPrompt(e.target.value);
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Ví dụ: Thèm cay nồng Tứ Xuyên, không ngò gai, ăn thanh đạm..."
                    className={`w-full pl-4 pr-28 py-3 text-sm bg-white border rounded-full text-[#1A1D1A] placeholder:text-[#8A9188] focus:outline-none focus:ring-2 transition ${
                      validationError
                        ? 'border-[#C84B24] focus:ring-[#C84B24]/20 focus:border-[#C84B24]'
                        : 'border-[#E5DFD2] focus:ring-[#0B3B24]/20 focus:border-[#0B3B24]'
                    }`}
                  />
                  <div className="absolute right-1.5 flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleVoiceInput}
                      className={`p-2 rounded-full transition cursor-pointer ${
                        isListening
                          ? 'bg-[#C84B24] text-white animate-pulse'
                          : 'text-[#5F665E] hover:text-[#0B3B24] hover:bg-[#E8F0E8]'
                      }`}
                      title="Nhập bằng giọng nói"
                      aria-label="Nhập bằng giọng nói"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 02-3-3V5a3 3 0 116 0v6a3 3 0 02-3 3z" />
                      </svg>
                    </button>
                    <button
                      type="submit"
                      disabled={loading || !prompt.trim()}
                      className="px-4 py-2 rounded-full bg-[#0B3B24] hover:bg-[#072A19] disabled:opacity-40 text-[#FBF9F5] text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                    >
                      {loading ? (
                        <div className="w-4 h-4 border-2 border-[#FBF9F5] border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <span>Gửi</span>
                          <span>✨</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1.5 px-2 text-[11px]">
                  {validationError ? (
                    <span className="text-[#C84B24] font-medium" role="alert">
                      {validationError}
                    </span>
                  ) : (
                    <span className="text-[#7A8278]">{copy.inputHelper}</span>
                  )}
                  <span
                    className={`shrink-0 tabular-nums font-medium ${
                      prompt.length >= MAX_PROMPT_LENGTH ? 'text-[#C84B24]' : 'text-[#7A8278]'
                    }`}
                  >
                    {prompt.length}/{MAX_PROMPT_LENGTH}
                  </span>
                </div>
              </form>

              {/* Loading State */}
              {loading && (
                <div className="p-4 rounded-2xl bg-[#E8F0E8] border border-[#CFE0D1] flex items-center gap-3 animate-pulse">
                  <div className="w-8 h-8 rounded-full bg-[#0B3B24] flex items-center justify-center text-[#D4F06D] text-base">
                    ✨
                  </div>
                  <div className="text-xs text-[#0B3B24]">
                    <p className="font-bold">AI Taste Concierge đang phân tích khẩu vị của bạn...</p>
                    <p className="text-[#365B46] mt-0.5">Đang chọn món phù hợp và tự động cân chỉnh gia vị theo gu riêng.</p>
                  </div>
                </div>
              )}

              {/* Error State */}
              {error && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
                  <span className="text-base">⚠️</span>
                  <div>
                    <p className="font-bold">Rất tiếc, đã có lỗi xảy ra</p>
                    <p className="mt-0.5">{error}</p>
                  </div>
                </div>
              )}

              {/* AI Result Display */}
              {result && !loading && (
                result.rejected || !result.recommendedDish ? (
                  <div
                    className="p-4 sm:p-5 rounded-2xl bg-[#F3EFE6] border border-[#E5DFD2] space-y-3"
                    role="status"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#0B3B24] text-[#D4F06D] flex items-center justify-center text-base shrink-0">
                        🛡️
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-xs sm:text-sm font-bold text-[#0B3B24]">
                            {copy.guardrailHeader}
                          </h3>
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#FBF9F5] border border-[#E5DFD2] text-[#5F665E]">
                            {copy.guardrailBadge}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#1A1D1A] leading-relaxed mt-1.5">
                          {result.reply}
                        </p>
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FBF9F5] border border-[#E5DFD2] text-xs text-[#5F665E] leading-relaxed flex items-start gap-2">
                      <span className="shrink-0">💡</span>
                      <span>{copy.guardrailHint}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4 pt-1">
                    {/* Assistant message bubble */}
                    <div className="p-4 rounded-2xl bg-[#F3EFE6] border border-[#E5DFD2]">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-base">🤖</span>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#0B3B24]">
                          Lời nhắn từ Trợ Lý AI:
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#1A1D1A] leading-relaxed">
                        {result.reply}
                      </p>
                    </div>

                    {/* Recommended Dish Preview Card */}
                    <div className="border border-[#E5DFD2] rounded-2xl overflow-hidden shadow-2xs hover:border-[#0B3B24]/40 transition bg-white">
                      <div className="flex flex-col sm:flex-row">
                        <div className="sm:w-36 h-32 sm:h-auto relative overflow-hidden bg-[#F3EFE6] shrink-0">
                          <img
                            src={getLocalDishImage(result.recommendedDish.dishSlug)}
                            alt={result.recommendedDish.dishName}
                            onError={(e) => handleDishImageError(e, result.recommendedDish!.dishSlug)}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-2 left-2 px-2.5 py-0.5 rounded-full bg-[#0B3B24]/85 backdrop-blur-xs text-[10px] text-[#FBF9F5] font-bold">
                            Được gợi ý
                          </div>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-baseline justify-between gap-2">
                              <h3 className="font-serif-editorial font-semibold text-lg text-[#1A1D1A]">
                                {result.recommendedDish.dishName}
                              </h3>
                              <span className="text-sm font-extrabold text-[#0B3B24]">
                                {formatPrice(result.recommendedDish.basePrice, language)}
                              </span>
                            </div>
                            <p className="text-xs text-[#5F665E] mt-1 leading-relaxed">
                              {result.recommendedDish.reason}
                            </p>
                          </div>

                          {/* Customization Summary Tags */}
                          {result.customization && (
                            <div className="mt-3 pt-3 border-t border-[#E5DFD2]">
                              <p className="text-[10px] font-bold text-[#5F665E] uppercase tracking-wider">
                                Cấu hình nêm nếm độc quyền đã tạo:
                              </p>
                              {renderTasteSummaryTags(result.customization)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 1-Click Action Button */}
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className="w-full py-3.5 px-5 rounded-full bg-[#0B3B24] hover:bg-[#072A19] text-[#FBF9F5] font-bold text-sm shadow-sm active:scale-[0.99] transition cursor-pointer flex items-center justify-center gap-2"
                      >
                        <span>⚡</span>
                        <span>Thêm Món Đã Tùy Biến Vào Giỏ Hàng</span>
                      </button>

                      {/* Added Toast & Cart Link */}
                      {addedToast && (
                        <div className="mt-3 p-3 rounded-2xl bg-[#E8F0E8] border border-[#CFE0D1] text-[#0B3B24] text-xs flex items-center justify-between animate-fade-in">
                          <div className="flex items-center gap-1.5 font-bold">
                            <span>✅</span>
                            <span>Đã thêm món vào giỏ hàng thành công!</span>
                          </div>
                          <button
                            type="button"
                            onClick={handleViewCart}
                            className="font-bold underline text-[#0B3B24] hover:text-[#072A19] cursor-pointer ml-2"
                          >
                            Xem giỏ hàng / Thanh toán &rarr;
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default AITasteConciergeModal;
