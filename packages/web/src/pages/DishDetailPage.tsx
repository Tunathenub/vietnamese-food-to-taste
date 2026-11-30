import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import { useTasteStore } from '../stores/taste-store';
import { useCartStore } from '../stores/cart-store';
import { useTranslation, getLocalizedDish } from '../i18n';
import { api } from '../lib/api-client';
import { CulturalStorySection } from '../components/CulturalStorySection';
import {
  DISH_FALLBACK_IMAGES,
  DishBadgeInput,
  formatAllergenBadges,
  formatDietaryBadges,
  getLocalDishImage,
  handleDishImageError,
} from '../lib/dish-helpers';

interface DishDetailData {
  id: string;
  slug: string;
  name: string;
  shortDescription?: string;
  description?: string;
  imageUrl?: string;
  category: string;
  basePrice: number;
  preparationTimeMinutes: number;
  isVegetarianFriendly?: boolean;
  allergens?: DishBadgeInput[];
  dietaryTags?: DishBadgeInput[];
  tasteConfigurations: Array<{
    code: string;
    name: string;
    baseValue: number;
    minValue: number;
    maxValue: number;
    options: Array<{
      value: number;
      customerLabel: string;
      customerDescription?: string;
      priceDelta: number;
    }>;
  }>;
  ingredients: Array<{
    ingredientId: string;
    name: string;
    role: string;
    defaultQuantity: number;
    minQuantity: number;
    maxQuantity: number;
    unit: string;
    priceDeltaPerStep: number;
    isQuantityAdjustable: boolean;
  }>;
  substitutions: Array<{
    id: string;
    originalIngredientName: string;
    substituteIngredientName: string;
    reason?: string;
    priceDelta: number;
  }>;
}

const FALLBACK_DETAILS: Record<string, DishDetailData> = {
  'bun-cha': {
    id: 'bun-cha-uuid',
    slug: 'bun-cha',
    name: 'Bún Chả Hà Nội',
    shortDescription: 'Thịt heo nướng than hoa thơm lừng ăn kèm bún tươi và nước chấm chua ngọt.',
    description: 'Chả viên và chả miếng nướng than hoa vàng ruộm thơm nức mũi, thả vào bát nước chấm chua ngọt có nộm đu đủ xanh cà rốt giòn rụm.',
    imageUrl: getLocalDishImage('bun-cha'),
    category: 'NOODLE',
    basePrice: 60000,
    preparationTimeMinutes: 12,
    isVegetarianFriendly: true,
    allergens: ['FISH'],
    dietaryTags: ['DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'sweetness',
        name: 'Độ ngọt nước chấm (Sweetness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        options: [
          { value: 1, customerLabel: 'Ngọt thanh nhẹ', customerDescription: 'Giảm 50% đường trong nước chấm', priceDelta: 0 },
          { value: 3, customerLabel: 'Chuẩn vị Hà Nội', customerDescription: 'Chua ngọt hài hòa truyền thống', priceDelta: 0 },
          { value: 5, customerLabel: 'Ngọt đậm', customerDescription: 'Thiên ngọt kiểu miền Nam', priceDelta: 0 },
        ],
      },
      {
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        options: [
          { value: 1, customerLabel: 'Chua dịu', customerDescription: 'Ít giấm tỏi', priceDelta: 0 },
          { value: 3, customerLabel: 'Chua thanh vừa miệng', customerDescription: 'Cân bằng giấm tỏi và đu đủ ngâm', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-pork',
        name: 'Thịt chả nướng',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'suất',
        priceDeltaPerStep: 25000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-cha-tofu',
        originalIngredientName: 'Thịt chả nướng',
        substituteIngredientName: 'Chả đậu hũ nướng nấm',
        reason: 'Ăn chay lành mạnh',
        priceDelta: -15000,
      },
    ],
  },
  'pho-bo': {
    id: 'pho-bo-uuid',
    slug: 'pho-bo',
    name: 'Phở Bò Hà Nội',
    shortDescription: 'Bánh phở mềm cùng nước dùng hầm xương bò 12 tiếng thơm thảo mộc quế hồi.',
    description: 'Món ăn quốc hồn quốc túy của Việt Nam. Nước dùng được ninh kỹ từ xương ống bò tươi cùng gừng nướng, thảo quả, hoa hồi và quế chi. Thịt bò tái mềm ngọt tự nhiên, bánh phở tươi tráng mềm mướt.',
    imageUrl: getLocalDishImage('pho-bo'),
    category: 'NOODLE_SOUP',
    basePrice: 65000,
    preparationTimeMinutes: 15,
    isVegetarianFriendly: true,
    allergens: ['FISH', 'SOY'],
    dietaryTags: ['DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 0,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không dùng ớt hay sa tế', priceDelta: 0 },
          { value: 1, customerLabel: 'Hơi cay', customerDescription: 'Vài lát ớt tươi nhẹ nhàng', priceDelta: 0 },
          { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Ớt tươi và tương ớt', priceDelta: 0 },
        ],
      },
      {
        code: 'fish_sauce_intensity',
        name: 'Vị nước mắm (Fish Sauce)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không mắm', customerDescription: 'Nêm muối biển thanh dịu', priceDelta: 0 },
          { value: 3, customerLabel: 'Chuẩn vị truyền thống', customerDescription: 'Đậm vị nước mắm cốt nhĩ', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-beef',
        name: 'Thịt bò tươi',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 20000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-pho-tofu',
        originalIngredientName: 'Thịt bò tươi',
        substituteIngredientName: 'Đậu phụ chiên',
        reason: 'Tùy chọn ăn chay',
        priceDelta: -10000,
      },
    ],
  },
  'bun-bo-hue': {
    id: 'bun-bo-hue-uuid',
    slug: 'bun-bo-hue',
    name: 'Bún Bò Huế Cố Đô',
    shortDescription: 'Sợi bún to đậm đà trong nước dùng cay nồng hương sả, mắm ruốc và thịt bò bắp hoa.',
    description: 'Đặc sản cố đô Huế với nước dùng ninh từ xương bò và giò heo, dậy mùi thơm nồng nàn của sả cây đập dập, mắm ruốc Huế và sa tế ớt.',
    imageUrl: getLocalDishImage('bun-bo-hue'),
    category: 'NOODLE_SOUP',
    basePrice: 70000,
    preparationTimeMinutes: 18,
    isVegetarianFriendly: false,
    allergens: ['FISH', 'SHELLFISH'],
    dietaryTags: ['DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'spice_level',
        name: 'Độ cay sa tế (Spiciness)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không cho sa tế ớt', priceDelta: 0 },
          { value: 2, customerLabel: 'Cay dịu', customerDescription: 'Chút sa tế thơm nhẹ', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay nồng chuẩn Huế', customerDescription: 'Sa tế ớt Huế cay đậm đà', priceDelta: 0 },
        ],
      },
      {
        code: 'herb_intensity',
        name: 'Rau thơm & Hoa chuối (Herbs)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không rau sống', customerDescription: 'Không bắp chuối bào và rau thơm', priceDelta: 0 },
          { value: 3, customerLabel: 'Đầy đủ rau ghém', customerDescription: 'Hoa chuối bào, rau muống chẻ, húng quế', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-beef',
        name: 'Thịt bắp bò & chả Huế',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 25000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [],
  },
  'banh-mi': {
    id: 'banh-mi-uuid',
    slug: 'banh-mi',
    name: 'Bánh Mì Kẹp Đặc Biệt',
    shortDescription: 'Vỏ bánh giòn rụm kẹp pate béo ngậy, thịt xá xíu, đồ chua giòn và sốt ớt thơm.',
    description: 'Bánh mì Việt Nam nướng nóng giòn rụm với nhân pate gan thủ công, thịt xá xíu mềm thơm, đồ chua cà rốt củ cải, dưa leo và rau mùi.',
    imageUrl: getLocalDishImage('banh-mi'),
    category: 'SANDWICH',
    basePrice: 35000,
    preparationTimeMinutes: 5,
    isVegetarianFriendly: true,
    allergens: ['GLUTEN', 'EGG', 'SOY'],
    dietaryTags: ['DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 2,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không ớt, không tương ớt', priceDelta: 0 },
          { value: 2, customerLabel: 'Cay nhẹ', customerDescription: 'Một đường tương ớt vừa vị', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Ớt tươi thái lát + tương ớt', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-pork-belly',
        name: 'Thịt xá xíu & Pate',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 15000,
        isQuantityAdjustable: true,
      },
      {
        ingredientId: 'ing-cilantro',
        name: 'Ngò rí & rau mùi',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-bm-tofu',
        originalIngredientName: 'Thịt xá xíu & Pate',
        substituteIngredientName: 'Đậu hũ sốt nấm chay',
        reason: 'Tùy chọn ăn chay',
        priceDelta: -5000,
      },
    ],
  },
  'com-tam': {
    id: 'com-tam-uuid',
    slug: 'com-tam',
    name: 'Cơm Tấm Sườn Bì Chả',
    shortDescription: 'Hạt gạo tấm dẻo thơm ăn cùng sườn cốt lết nướng mật ong, bì sợi và chả trứng hấp.',
    description: 'Món cơm trứ danh Sài Gòn với sườn heo tẩm ướp mật ong nướng thơm lừng, bì thính, chả trứng hấp béo bùi, mỡ hành và nước mắm chua ngọt.',
    imageUrl: getLocalDishImage('com-tam'),
    category: 'RICE',
    basePrice: 70000,
    preparationTimeMinutes: 20,
    isVegetarianFriendly: false,
    allergens: ['FISH', 'EGG', 'SOY'],
    dietaryTags: ['DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'sweetness',
        name: 'Độ ngọt nước mắm (Sweetness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        options: [
          { value: 1, customerLabel: 'Ngọt dịu', customerDescription: 'Nước mắm pha thanh nhẹ', priceDelta: 0 },
          { value: 3, customerLabel: 'Chuẩn vị Sài Gòn', customerDescription: 'Nước mắm sệt ngọt hài hòa', priceDelta: 0 },
          { value: 5, customerLabel: 'Ngọt đậm', customerDescription: 'Thiên ngọt đậm đà', priceDelta: 0 },
        ],
      },
      {
        code: 'oil_richness',
        name: 'Độ béo mỡ hành (Richness)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không mỡ hành', customerDescription: 'Không rưới mỡ hành lên cơm', priceDelta: 0 },
          { value: 3, customerLabel: 'Mỡ hành vừa phải', customerDescription: 'Thơm ngậy chuẩn vị', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-pork-chop',
        name: 'Sườn cốt lết nướng mật ong',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'miếng',
        priceDeltaPerStep: 30000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [],
  },
  'goi-cuon': {
    id: 'goi-cuon-uuid',
    slug: 'goi-cuon',
    name: 'Gỏi Cuốn Tôm Thịt',
    shortDescription: 'Bánh tráng dẻo cuốn tôm tươi, thịt ba chỉ, bún và rau thơm, chấm sốt tương đậu phộng.',
    description: 'Khai vị thanh mát chuẩn Việt với tôm sú luộc đỏ au, thịt ba chỉ thái mỏng, bún tươi, hẹ và rau sống cuốn trong bánh tráng mỏng, kèm tương đậu phộng béo bùi.',
    imageUrl: getLocalDishImage('goi-cuon'),
    category: 'APPETIZER',
    basePrice: 50000,
    preparationTimeMinutes: 12,
    isVegetarianFriendly: true,
    allergens: ['PEANUT', 'SHELLFISH', 'SOY'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'herb_intensity',
        name: 'Rau thơm & Hẹ (Fresh Herbs)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 1, customerLabel: 'Ít rau thơm', customerDescription: 'Chủ yếu xà lách và dưa leo', priceDelta: 0 },
          { value: 3, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Hẹ tươi, tía tô, húng lủi', priceDelta: 0 },
        ],
      },
      {
        code: 'spice_level',
        name: 'Độ cay tương chấm (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Tương đậu phộng không ớt', priceDelta: 0 },
          { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Thêm chút ớt xay trong tương', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-shrimp',
        name: 'Tôm sú tươi & Thịt ba chỉ',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 20000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-gc-tofu',
        originalIngredientName: 'Tôm sú tươi & Thịt ba chỉ',
        substituteIngredientName: 'Đậu hũ chiên giòn & Nấm',
        reason: 'Tùy chọn ăn chay',
        priceDelta: -5000,
      },
    ],
  },
  'banh-xeo': {
    id: 'banh-xeo-uuid',
    slug: 'banh-xeo',
    name: 'Bánh Xèo Giòn Rụm',
    shortDescription: 'Vỏ bánh nghệ giòn tan nhân tôm thịt giá đỗ, cuốn rau sống chấm nước mắm chua ngọt.',
    description: 'Bánh xèo vàng ươm từ bột gạo pha nước cốt dừa và bột nghệ, đổ chảo nóng giòn rụm với tôm tươi, thịt ba chỉ và giá đỗ, ăn kèm cải xanh và rau thơm.',
    imageUrl: getLocalDishImage('banh-xeo'),
    category: 'APPETIZER',
    basePrice: 65000,
    preparationTimeMinutes: 22,
    isVegetarianFriendly: true,
    allergens: ['SHELLFISH', 'FISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'oil_richness',
        name: 'Độ giòn béo vỏ bánh (Richness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        options: [
          { value: 1, customerLabel: 'Ít dầu thanh nhẹ', customerDescription: 'Áp chảo ít dầu', priceDelta: 0 },
          { value: 3, customerLabel: 'Giòn rụm truyền thống', customerDescription: 'Vỏ bánh giòn tan nước cốt dừa', priceDelta: 0 },
        ],
      },
      {
        code: 'fish_sauce_intensity',
        name: 'Nước chấm chua ngọt (Fish Sauce)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Nước tương chay', customerDescription: 'Dùng nước tương pha thay nước mắm', priceDelta: 0 },
          { value: 3, customerLabel: 'Nước mắm tỏi ớt', customerDescription: 'Chuẩn vị truyền thống', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-shrimp-pork',
        name: 'Tôm tươi & Thịt ba chỉ',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 20000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-bx-tofu',
        originalIngredientName: 'Tôm tươi & Thịt ba chỉ',
        substituteIngredientName: 'Đậu hũ & Nấm bào ngư',
        reason: 'Tùy chọn ăn chay',
        priceDelta: -10000,
      },
    ],
  },
  'pho-chay': {
    id: 'pho-chay-uuid',
    slug: 'pho-chay',
    name: 'Phở Chay Thanh Đạm',
    shortDescription: 'Nước dùng rau củ nấm hương ninh ngọt tự nhiên, bánh phở mềm cùng đậu hũ chiên và nấm tươi.',
    description: 'Phiên bản phở chay thanh tịnh 100% thực vật. Nước dùng được hầm từ củ cải trắng, cà rốt, lê, nấm hương khô cùng quế hồi thảo quả, phục vụ với đậu hũ chiên vàng và nấm đùi gà.',
    imageUrl: getLocalDishImage('pho-chay'),
    category: 'NOODLE_SOUP',
    basePrice: 60000,
    preparationTimeMinutes: 15,
    isVegetarianFriendly: true,
    allergens: ['SOY'],
    dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'],
    tasteConfigurations: [
      {
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 0,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Giữ nguyên vị ngọt thanh của nấm và rau củ', priceDelta: 0 },
          { value: 2, customerLabel: 'Cay nhẹ', customerDescription: 'Thêm ớt tươi thái lát', priceDelta: 0 },
        ],
      },
      {
        code: 'herb_intensity',
        name: 'Rau thơm (Fresh Herbs)',
        baseValue: 4,
        minValue: 0,
        maxValue: 5,
        options: [
          { value: 0, customerLabel: 'Không hành ngò', customerDescription: 'Phù hợp ăn chay trường không ngũ tân', priceDelta: 0 },
          { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Húng quế, ngò gai, giá đỗ tươi', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        ingredientId: 'ing-tofu',
        name: 'Đậu hũ chiên & Nấm hương',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 15000,
        isQuantityAdjustable: true,
      },
    ],
    substitutions: [],
  },
};

export function DishDetailPage() {
  const { dishSlug } = useParams<{ dishSlug: string }>();
  const navigate = useNavigate();
  const { activeProfile, personalPreferences } = useTasteStore();
  const addItem = useCartStore((state) => state.addItem);
  const { t, language, formatPrice } = useTranslation();

  const [dish, setDish] = useState<DishDetailData | null>(() => {
    return dishSlug ? (FALLBACK_DETAILS[dishSlug] ?? null) : null;
  });
  const [tasteValues, setTasteValues] = useState<Record<string, number>>(() => {
    const fallback = dishSlug ? FALLBACK_DETAILS[dishSlug] : null;
    if (!fallback?.tasteConfigurations) return {};
    const init: Record<string, number> = {};
    for (const config of fallback.tasteConfigurations) {
      let val = config.baseValue;
      if (personalPreferences[config.code] !== undefined) {
        val = personalPreferences[config.code];
      } else if (activeProfile?.defaults?.[config.code] !== undefined) {
        val = activeProfile.defaults[config.code];
      }
      init[config.code] = Math.max(config.minValue ?? 0, Math.min(config.maxValue ?? 5, val));
    }
    return init;
  });
  const [ingredientQuantities, setIngredientQuantities] = useState<Record<string, number>>(() => {
    const fallback = dishSlug ? FALLBACK_DETAILS[dishSlug] : null;
    if (!fallback?.ingredients) return {};
    const init: Record<string, number> = {};
    for (const ing of fallback.ingredients) {
      init[ing.ingredientId] = ing.defaultQuantity;
    }
    return init;
  });
  const [selectedSubstitutions, setSelectedSubstitutions] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [addedToast, setAddedToast] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function initDishData(data: DishDetailData) {
    setDish(data);

    const initialTastes: Record<string, number> = {};
    if (data.tasteConfigurations) {
      for (const config of data.tasteConfigurations) {
        let val = config.baseValue;
        if (personalPreferences[config.code] !== undefined) {
          val = personalPreferences[config.code];
        } else if (activeProfile?.defaults?.[config.code] !== undefined) {
          val = activeProfile.defaults[config.code];
        }
        initialTastes[config.code] = Math.max(config.minValue ?? 0, Math.min(config.maxValue ?? 5, val));
      }
    }
    setTasteValues(initialTastes);

    const initialIngs: Record<string, number> = {};
    if (data.ingredients) {
      for (const ing of data.ingredients) {
        initialIngs[ing.ingredientId] = ing.defaultQuantity;
      }
    }
    setIngredientQuantities(initialIngs);
  }

  useEffect(() => {
    async function loadDish() {
      if (!dishSlug) return;
      try {
        const res = await api.get<DishDetailData>(`/dishes/${dishSlug}`);
        if (res.data) {
          initDishData(res.data);
          return;
        }
      } catch (err) {
        console.warn('Using fallback dish data:', err);
      }

      const fallback = FALLBACK_DETAILS[dishSlug] ?? FALLBACK_DETAILS['pho-bo'];
      if (fallback) {
        initDishData(fallback);
      } else {
        setError(t.common.error);
      }
    }

    loadDish();
  }, [dishSlug, activeProfile, personalPreferences]);

  const handleTasteChange = (code: string, val: number) => {
    setTasteValues((prev) => ({ ...prev, [code]: val }));
  };

  const handleIngredientChange = (id: string, delta: number, min: number, max: number) => {
    setIngredientQuantities((prev) => {
      const current = prev[id] ?? 1;
      const next = Math.max(min, Math.min(max, current + delta));
      return { ...prev, [id]: next };
    });
  };

  const handleToggleSub = (subId: string) => {
    setSelectedSubstitutions((prev) =>
      prev.includes(subId) ? prev.filter((id) => id !== subId) : [...prev, subId]
    );
  };

  const handleAddToCart = () => {
    if (!dish) return;
    const loc = getLocalizedDish(dish.slug, dish.name, dish.shortDescription, language);

    addItem({
      dishId: dish.id,
      dishName: loc.name,
      dishSlug: dish.slug,
      quantity,
      basePrice: dish.basePrice,
      currency: 'VND',
      tasteProfileCode: activeProfile?.code,
      tasteValues,
      ingredientQuantities,
      substitutionIds: selectedSubstitutions,
      notes,
    });

    const openDrawer = (useCartStore.getState() as { openDrawer?: () => void }).openDrawer;
    setAddedToast(true);
    if (openDrawer) {
      openDrawer();
      setTimeout(() => setAddedToast(false), 2200);
    } else {
      setTimeout(() => {
        setAddedToast(false);
        navigate('/cart');
      }, 1200);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex flex-col items-center justify-center p-4">
        <p className="text-red-700 font-semibold">{error}</p>
        <Link
          to="/menu"
          className="mt-4 rounded-full bg-[#0B3B24] px-5 py-2 text-xs font-semibold text-[#FBF9F5]"
        >
          {t.common.backToMenu}
        </Link>
      </div>
    );
  }

  if (!dish) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <p className="text-[#5C665E] text-sm font-medium">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  const locDish = getLocalizedDish(dish.slug, dish.name, dish.shortDescription, language);
  const dietaryBadges = formatDietaryBadges(dish.dietaryTags, dish.isVegetarianFriendly);
  const allergenBadges = formatAllergenBadges(dish.allergens);
  const imageSrc = dish.imageUrl || getLocalDishImage(dish.slug) || DISH_FALLBACK_IMAGES[dish.slug] || '';

  let customizationDelta = 0;
  if (dish.tasteConfigurations) {
    for (const tc of dish.tasteConfigurations) {
      const val = tasteValues[tc.code];
      const opt = tc.options?.find((o) => o.value === val);
      if (opt) customizationDelta += opt.priceDelta;
    }
  }

  if (dish.ingredients) {
    for (const ing of dish.ingredients) {
      const qty = ingredientQuantities[ing.ingredientId] ?? ing.defaultQuantity;
      customizationDelta += (qty - ing.defaultQuantity) * ing.priceDeltaPerStep;
    }
  }

  if (dish.substitutions) {
    for (const subId of selectedSubstitutions) {
      const sub = dish.substitutions.find((s) => s.id === subId);
      if (sub) customizationDelta += sub.priceDelta;
    }
  }

  const unitPrice = dish.basePrice + customizationDelta;
  const totalItemPrice = unitPrice * quantity;
  const hasSubstitutions = Boolean(dish.substitutions && dish.substitutions.length > 0);
  const notesStepNumber = hasSubstitutions ? '04' : '03';

  const localizedProfileName =
    t.taste.presetProfiles[activeProfile?.code as keyof typeof t.taste.presetProfiles]?.name ||
    activeProfile?.name;

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1A1A1A] flex flex-col">
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Editorial Breadcrumb */}
        <nav className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#5C665E]">
            <Link to="/" className="hover:text-[#0B3B24] transition-colors">{t.nav.home}</Link>
            <span>/</span>
            <Link to="/menu" className="hover:text-[#0B3B24] transition-colors">{t.nav.menu}</Link>
            <span>/</span>
            <span className="font-semibold text-[#1A1A1A]">{locDish.name}</span>
          </div>

          <Link
            to="/menu"
            className="text-xs font-semibold text-[#0B3B24] hover:underline"
          >
            {t.common.backToMenu}
          </Link>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Sticky Column: Showcase + "Your Dish Build" Live Summary */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            {/* Dish Showcase Card */}
            <div className="rounded-3xl bg-white border border-[#E5DFD2] overflow-hidden shadow-2xs">
              <div className="relative aspect-[4/3] overflow-hidden bg-[#F3EFE6]">
                <img
                  src={imageSrc}
                  alt={locDish.name}
                  onError={(e) => handleDishImageError(e, dish.slug)}
                  className="h-full w-full object-cover"
                />
                <span className="absolute top-4 left-4 rounded-full bg-[#FBF9F5]/95 backdrop-blur-xs border border-[#E5DFD2] px-3.5 py-1 text-xs font-semibold text-[#1A1A1A] shadow-2xs">
                  ⏱ {dish.preparationTimeMinutes} {t.common.minutes} {t.dish.prepTime.toLowerCase()}
                </span>
              </div>

              <div className="p-6">
                <h1 className="font-serif-editorial text-3xl sm:text-4xl font-medium text-[#1A1A1A] leading-tight mb-3">
                  {locDish.name}
                </h1>

                {(dietaryBadges.length > 0 || allergenBadges.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 mb-3.5">
                    {dietaryBadges.map((badge) => (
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

                <p className="text-[#5C665E] leading-relaxed text-xs sm:text-sm mb-5">
                  {locDish.shortDescription || dish.description}
                </p>

                <div className="flex items-end justify-between border-t border-[#F3EFE6] pt-4">
                  <div>
                    <div className="text-[11px] text-[#7A847C] font-semibold uppercase tracking-wider mb-0.5">
                      {t.common.price}
                    </div>
                    <div className="text-xl sm:text-2xl font-bold text-[#0B3B24]">
                      {formatPrice(dish.basePrice)}
                    </div>
                  </div>
                  {activeProfile && (
                    <Link
                      to="/taste-profiles"
                      className="rounded-full bg-[#F3EFE6] border border-[#E5DFD2] px-3 py-1 text-[11px] font-medium text-[#2C352E] hover:border-[#0B3B24]/40 transition-colors"
                    >
                      {activeProfile.flag} {localizedProfileName}
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* "Your Dish Build" Live Summary Card */}
            <div className="bg-[#F3EFE6] border border-[#E5DFD2] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5DFD2] pb-3">
                <div>
                  <h2 className="font-serif-editorial text-xl font-medium text-[#1A1A1A]">
                    {language === 'vi'
                      ? 'Tùy Chỉnh Món Của Bạn'
                      : language === 'ko'
                      ? '나만의 맞춤 메뉴'
                      : language === 'ja'
                      ? 'カスタム内容'
                      : language === 'zh'
                      ? '您的专属定制'
                      : 'Your Dish Build'}
                  </h2>
                  <p className="text-[11px] text-[#5C665E]">
                    {t.dish.customizedForYou}
                  </p>
                </div>
                <span className="rounded-full bg-[#E8F0E8] border border-[#C5DEC8] px-2.5 py-0.5 text-[11px] font-semibold text-[#0B3B24]">
                  {language === 'vi' ? 'Trực tiếp' : 'Live'}
                </span>
              </div>

              {/* Dynamic Choices List */}
              <div className="space-y-2.5 text-xs">
                {dish.tasteConfigurations?.map((tc) => {
                  const val = tasteValues[tc.code] ?? tc.baseValue;
                  const attrKey = tc.code as keyof typeof t.taste.attributes;
                  const localizedAttr = t.taste.attributes[attrKey];
                  const labelText = language === 'vi' ? tc.name : (localizedAttr ? localizedAttr.name : tc.name);
                  const opt = tc.options?.find((o) => o.value === val);
                  const levelLabel = localizedAttr?.levels[val] ?? opt?.customerLabel ?? `Level ${val}`;

                  return (
                    <div key={tc.code} className="flex items-center justify-between gap-3">
                      <span className="text-[#5C665E] truncate">{labelText}</span>
                      <span className="font-semibold text-[#0B3B24] shrink-0 text-right">
                        {levelLabel}
                      </span>
                    </div>
                  );
                })}

                {dish.ingredients?.map((ing) => {
                  const qty = ingredientQuantities[ing.ingredientId] ?? ing.defaultQuantity;
                  const delta = qty - ing.defaultQuantity;
                  return (
                    <div key={ing.ingredientId} className="flex items-center justify-between gap-3">
                      <span className="text-[#5C665E] truncate">{ing.name}</span>
                      <span className="font-semibold text-[#1A1A1A] shrink-0">
                        {qty} {ing.unit}
                        {delta !== 0 && (
                          <span className="ml-1 text-[#0B3B24]">
                            ({delta > 0 ? `+${delta}` : delta})
                          </span>
                        )}
                      </span>
                    </div>
                  );
                })}

                {selectedSubstitutions.length > 0 && dish.substitutions?.map((sub) => {
                  if (!selectedSubstitutions.includes(sub.id)) return null;
                  return (
                    <div key={sub.id} className="flex items-center justify-between gap-3">
                      <span className="text-[#5C665E] truncate">
                        {language === 'vi' ? 'Thay thế' : 'Swap'}
                      </span>
                      <span className="font-semibold text-[#0B3B24] shrink-0 text-right">
                        {sub.substituteIngredientName}
                        {sub.priceDelta !== 0 && ` (${sub.priceDelta > 0 ? `+${formatPrice(sub.priceDelta, false)}` : formatPrice(sub.priceDelta, false)})`}
                      </span>
                    </div>
                  );
                })}

                {notes.trim() && (
                  <div className="rounded-xl bg-white/80 border border-[#E5DFD2] px-3 py-2 text-[11px] text-[#2C352E]">
                    <span className="font-semibold text-[#0B3B24]">{t.dish.specialNotes}: </span>
                    {notes}
                  </div>
                )}
              </div>

              {/* Price + Quantity Stepper + Primary Add to Bag */}
              <div className="border-t border-[#E5DFD2] pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] text-[#5C665E] block">
                      {t.common.price} / 1 {t.common.items}
                    </span>
                    <span className="text-sm font-semibold text-[#2C352E]">
                      {formatPrice(unitPrice)}
                    </span>
                  </div>

                  <div className="flex items-center rounded-full border border-[#E5DFD2] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      aria-label="Decrease quantity"
                      className="h-8 w-8 rounded-full font-bold text-[#1A1A1A] hover:bg-[#F3EFE6] disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-9 text-center font-bold text-sm text-[#1A1A1A]">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      aria-label="Increase quantity"
                      className="h-8 w-8 rounded-full font-bold text-[#1A1A1A] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider font-semibold text-[#5C665E]">
                      {t.common.total}
                    </div>
                    <div className="text-xl font-bold text-[#0B3B24]">
                      {formatPrice(totalItemPrice)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={addedToast}
                    className="flex-1 rounded-full bg-[#0B3B24] hover:bg-[#145333] px-6 py-3 font-semibold text-[#FBF9F5] shadow-xs transition-colors disabled:opacity-60 text-sm cursor-pointer"
                  >
                    {addedToast
                      ? `✓ ${t.common.addedToCart}`
                      : language === 'vi'
                      ? `Thêm vào túi • ${formatPrice(totalItemPrice, false)}`
                      : `Add to Bag • ${formatPrice(totalItemPrice, false)}`}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Assembly-Line Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* 01. Taste Attributes (Tactile Pill Option Cards) */}
            {dish.tasteConfigurations && dish.tasteConfigurations.length > 0 && (
              <section className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs">
                <div className="flex items-start justify-between gap-4 mb-6 pb-4 border-b border-[#F3EFE6]">
                  <div className="flex items-start gap-3.5">
                    <span className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] text-[#FBF9F5] text-xs font-bold px-3 py-1 shrink-0 mt-0.5">
                      01
                    </span>
                    <div>
                      <h2 className="font-serif-editorial text-2xl font-medium text-[#1A1A1A]">
                        {t.dish.customizationTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#5C665E] mt-0.5">
                        {t.dish.customizationSubtitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xl select-none">🌶️</span>
                </div>

                <div className="space-y-6">
                  {dish.tasteConfigurations.map((tc) => {
                    const currentValue = tasteValues[tc.code] ?? tc.baseValue;
                    const options = tc.options || [];
                    const currentOpt = options.find((o) => o.value === currentValue) ?? options[0];

                    // In Vietnamese, preserve the dish-specific taste config name (e.g. Độ ngọt nước chấm)
                    const attrKey = tc.code as keyof typeof t.taste.attributes;
                    const localizedAttr = t.taste.attributes[attrKey];
                    const labelText = language === 'vi' ? tc.name : (localizedAttr ? localizedAttr.name : tc.name);

                    const minVal = tc.minValue ?? 0;
                    const maxVal = tc.maxValue ?? 5;
                    const levels = Array.from({ length: maxVal - minVal + 1 }, (_, i) => minVal + i);

                    return (
                      <div key={tc.code} className="space-y-3">
                        <div className="flex flex-wrap justify-between items-center gap-2">
                          <div>
                            <label className="text-sm font-bold text-[#1A1A1A] block">{labelText}</label>
                            {(localizedAttr?.desc || (language === 'vi' && currentOpt?.customerDescription)) && (
                              <span className="text-xs text-[#5C665E]">
                                {language === 'vi'
                                  ? currentOpt?.customerDescription || localizedAttr?.desc
                                  : localizedAttr?.desc}
                              </span>
                            )}
                          </div>
                          <span className="rounded-full bg-[#E8F0E8] border border-[#C5DEC8] px-3 py-1 text-xs font-semibold text-[#0B3B24]">
                            {localizedAttr?.levels[currentValue] ?? currentOpt?.customerLabel ?? `Level ${currentValue}`}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {levels.map((lvl) => {
                            const isSelected = currentValue === lvl;
                            const opt = options.find((o) => o.value === lvl);
                            const optLabel =
                              localizedAttr?.levels[lvl] ??
                              opt?.customerLabel ??
                              `${language === 'vi' ? 'Mức' : 'Level'} ${lvl}`;
                            const optDesc = language === 'vi' ? opt?.customerDescription : undefined;

                            return (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => handleTasteChange(tc.code, lvl)}
                                aria-pressed={isSelected}
                                className={`text-left rounded-2xl p-3 border transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                                  isSelected
                                    ? 'bg-[#0B3B24] text-[#FBF9F5] border-[#0B3B24] shadow-xs'
                                    : 'bg-[#FBF9F5] text-[#1A1A1A] border-[#E5DFD2] hover:border-[#0B3B24]/50'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 w-full">
                                  <span
                                    className={`inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full text-[11px] font-bold ${
                                      isSelected
                                        ? 'bg-[#FBF9F5] text-[#0B3B24]'
                                        : 'bg-[#F3EFE6] text-[#2C352E]'
                                    }`}
                                  >
                                    {lvl}
                                  </span>
                                  {opt && opt.priceDelta !== 0 && (
                                    <span
                                      className={`text-[10px] font-semibold ${
                                        isSelected ? 'text-[#B7E1C4]' : 'text-[#0B3B24]'
                                      }`}
                                    >
                                      {opt.priceDelta > 0 ? `+${formatPrice(opt.priceDelta, false)}` : formatPrice(opt.priceDelta, false)}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs font-semibold leading-snug">
                                  {optLabel}
                                </div>
                                {optDesc && (
                                  <div
                                    className={`text-[11px] leading-snug line-clamp-2 ${
                                      isSelected ? 'text-[#DCEADF]' : 'text-[#5C665E]'
                                    }`}
                                  >
                                    {optDesc}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 02. Ingredients & Toppings */}
            {dish.ingredients && dish.ingredients.length > 0 && (
              <section className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs">
                <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#F3EFE6]">
                  <div className="flex items-start gap-3.5">
                    <span className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] text-[#FBF9F5] text-xs font-bold px-3 py-1 shrink-0 mt-0.5">
                      02
                    </span>
                    <div>
                      <h2 className="font-serif-editorial text-2xl font-medium text-[#1A1A1A]">
                        {t.dish.ingredientsTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#5C665E] mt-0.5">
                        {t.common.quantity} &amp; {t.dish.ingredientsTitle.toLowerCase()}
                      </p>
                    </div>
                  </div>
                  <span className="text-xl select-none">🥬</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {dish.ingredients.map((ing) => {
                    const currentQty = ingredientQuantities[ing.ingredientId] ?? ing.defaultQuantity;
                    return (
                      <div
                        key={ing.ingredientId}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#FBF9F5] p-4 border border-[#E5DFD2]"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-[#1A1A1A] truncate">{ing.name}</div>
                          <div className="text-[11px] text-[#5C665E] mt-0.5">
                            {t.taste.resetDefaults.split(' ')[0]}: {ing.defaultQuantity} {ing.unit}
                            {ing.priceDeltaPerStep > 0 && (
                              <span className="text-[#0B3B24] font-semibold ml-1">
                                (+{formatPrice(ing.priceDeltaPerStep, false)} / {ing.unit})
                              </span>
                            )}
                          </div>
                        </div>

                        {ing.isQuantityAdjustable ? (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleIngredientChange(ing.ingredientId, -1, ing.minQuantity, ing.maxQuantity)}
                              disabled={currentQty <= ing.minQuantity}
                              aria-label={`Decrease ${ing.name}`}
                              className="h-8 w-8 rounded-full bg-white border border-[#E5DFD2] font-bold text-[#1A1A1A] hover:bg-[#F3EFE6] disabled:opacity-40 transition-colors cursor-pointer"
                            >
                              -
                            </button>
                            <span className="font-bold text-xs min-w-10 text-center text-[#1A1A1A]">
                              {currentQty} {ing.unit}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleIngredientChange(ing.ingredientId, 1, ing.minQuantity, ing.maxQuantity)}
                              disabled={currentQty >= ing.maxQuantity}
                              aria-label={`Increase ${ing.name}`}
                              className="h-8 w-8 rounded-full bg-[#0B3B24] font-bold text-[#FBF9F5] hover:bg-[#145333] disabled:opacity-40 transition-colors cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-medium text-[#7A847C] shrink-0">
                            {t.common.optional}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 03. Dietary & Protein Swaps */}
            {hasSubstitutions && (
              <section className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs">
                <div className="flex items-start justify-between gap-4 mb-5 pb-4 border-b border-[#F3EFE6]">
                  <div className="flex items-start gap-3.5">
                    <span className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] text-[#FBF9F5] text-xs font-bold px-3 py-1 shrink-0 mt-0.5">
                      03
                    </span>
                    <div>
                      <h2 className="font-serif-editorial text-2xl font-medium text-[#1A1A1A]">
                        {t.dish.substitutionsTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#5C665E] mt-0.5">
                        {t.dish.substitutionsDesc}
                      </p>
                    </div>
                  </div>
                  <span className="text-xl select-none">🥗</span>
                </div>

                <div className="space-y-3">
                  {dish.substitutions.map((sub) => {
                    const isChecked = selectedSubstitutions.includes(sub.id);
                    return (
                      <label
                        key={sub.id}
                        className={`flex items-center justify-between gap-4 rounded-2xl p-4 border cursor-pointer transition-all ${
                          isChecked
                            ? 'border-[#0B3B24] bg-[#E8F0E8] shadow-2xs'
                            : 'border-[#E5DFD2] bg-[#FBF9F5] hover:border-[#0B3B24]/40'
                        }`}
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleSub(sub.id)}
                            className="sr-only"
                          />
                          <span
                            className={`mt-0.5 inline-flex items-center justify-center h-5 w-5 rounded-full border text-xs font-bold shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-[#0B3B24] border-[#0B3B24] text-[#FBF9F5]'
                                : 'bg-white border-[#D6CEBE] text-transparent'
                            }`}
                          >
                            ✓
                          </span>
                          <div className="text-xs min-w-0">
                            <div className="font-semibold text-[#1A1A1A] text-sm">
                              {sub.originalIngredientName} →{' '}
                              <span className="text-[#0B3B24] font-bold">{sub.substituteIngredientName}</span>
                            </div>
                            {sub.reason && <div className="text-[#5C665E] mt-0.5">{sub.reason}</div>}
                          </div>
                        </div>

                        {sub.priceDelta !== 0 && (
                          <span className="rounded-full bg-white border border-[#E5DFD2] px-3 py-1 font-semibold text-xs text-[#0B3B24] shrink-0">
                            {sub.priceDelta > 0
                              ? `+${formatPrice(sub.priceDelta, false)}`
                              : formatPrice(sub.priceDelta, false)}
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </section>
            )}

            {/* 04. Special Kitchen Notes & Allergen Notice + Mobile-Friendly Add to Bag Bar */}
            <section className="rounded-3xl bg-white p-6 sm:p-7 border border-[#E5DFD2] shadow-2xs space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#F3EFE6]">
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex items-center justify-center rounded-full bg-[#0B3B24] text-[#FBF9F5] text-xs font-bold px-3 py-1 shrink-0 mt-0.5">
                    {notesStepNumber}
                  </span>
                  <div>
                    <h2 className="font-serif-editorial text-2xl font-medium text-[#1A1A1A]">
                      {t.dish.specialNotes}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5C665E] mt-0.5">
                      {t.dish.allergensWarningTitle}
                    </p>
                  </div>
                </div>
                <span className="text-xl select-none">📝</span>
              </div>

              <div>
                <label htmlFor="dish-special-notes" className="block text-xs font-semibold uppercase tracking-wider text-[#5C665E] mb-2">
                  {t.dish.specialNotes}
                </label>
                <textarea
                  id="dish-special-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.dish.specialNotesPlaceholder}
                  rows={3}
                  className="w-full rounded-2xl bg-[#FBF9F5] border border-[#E5DFD2] p-3.5 text-xs sm:text-sm text-[#1A1A1A] placeholder:text-[#8A948C] focus:border-[#0B3B24] focus:ring-2 focus:ring-[#0B3B24]/15 focus:outline-hidden transition-all"
                />
              </div>

              {/* Allergen Warning Box */}
              <div className="rounded-2xl bg-[#FBF5E6] border border-[#E7D8B5] p-4 text-xs text-[#6B4A14] flex items-start gap-3">
                <span className="text-base shrink-0">⚠️</span>
                <div className="space-y-1.5">
                  <span className="font-bold block">{t.dish.allergensWarningTitle}</span>
                  {allergenBadges.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {allergenBadges.map((allergen) => (
                        <span
                          key={allergen.code}
                          className="inline-flex items-center gap-1 rounded-full bg-white border border-[#E7D8B5] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B4A14]"
                        >
                          ⚠️ {allergen.label}
                        </span>
                      ))}
                    </div>
                  )}
                  <span className="text-[11px] text-[#785213] block leading-relaxed">{t.dish.allergensNotice}</span>
                </div>
              </div>

              {/* Bottom Mobile-Friendly Add to Bag Bar */}
              <div className="rounded-2xl bg-[#F3EFE6] border border-[#E5DFD2] p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
                  <span className="text-xs font-semibold text-[#2C352E]">{t.common.quantity}:</span>
                  <div className="flex items-center rounded-full border border-[#E5DFD2] bg-white p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="h-8 w-8 rounded-full font-bold text-[#1A1A1A] hover:bg-[#F3EFE6] disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-9 text-center font-bold text-sm text-[#1A1A1A]">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="h-8 w-8 rounded-full font-bold text-[#1A1A1A] hover:bg-[#F3EFE6] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="text-left sm:text-right">
                    <div className="text-[10px] text-[#5C665E] font-bold uppercase tracking-wider">{t.common.total}</div>
                    <div className="text-lg font-bold text-[#0B3B24]">
                      {formatPrice(totalItemPrice)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={addedToast}
                    className="flex-1 sm:flex-none rounded-full bg-[#0B3B24] hover:bg-[#145333] px-6 py-3 font-semibold text-[#FBF9F5] shadow-xs transition-colors disabled:opacity-60 text-sm cursor-pointer"
                  >
                    {addedToast ? `✓ ${t.common.addedToCart}` : `🛍️ ${t.common.addToCart}`}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* AI Cultural Dish Storyteller & Dining Etiquette */}
        <div className="mt-14">
          <CulturalStorySection dishSlug={dishSlug} />
        </div>
      </main>
    </div>
  );
}
