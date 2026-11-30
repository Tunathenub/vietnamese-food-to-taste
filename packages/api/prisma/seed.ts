import '../src/lib/env.js';
import {
  PrismaClient,
  TasteProfileType,
  IngredientRole,
  UserRole,
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  FulfillmentType,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';

const prisma = new PrismaClient();

function hashPhone(phone: string): string {
  const normalized = phone.replace(/\D/g, '');
  return crypto
    .createHmac('sha256', process.env.PHONE_SECRET ?? 'vft_secret')
    .update(normalized)
    .digest('hex');
}

async function main() {
  console.log('Seeding Vietnamese Food to Taste database...');

  // ── Taste Attributes ──
  const attributes = [
    { code: 'spice_level', name: 'Độ cay (Spiciness)', minValue: 0, maxValue: 5 },
    { code: 'sweetness', name: 'Độ ngọt (Sweetness)', minValue: 0, maxValue: 5 },
    { code: 'sourness', name: 'Độ chua (Sourness)', minValue: 0, maxValue: 5 },
    { code: 'fish_sauce_intensity', name: 'Vị nước mắm (Fish Sauce)', minValue: 0, maxValue: 5 },
    { code: 'herb_intensity', name: 'Rau thơm (Herbs)', minValue: 0, maxValue: 5 },
    { code: 'oil_richness', name: 'Độ béo/dầu mỡ (Richness)', minValue: 0, maxValue: 5 },
  ];

  const attributeMap = new Map<string, string>();
  for (const attr of attributes) {
    const record = await prisma.tasteAttribute.upsert({
      where: { code: attr.code },
      update: attr,
      create: attr,
    });
    attributeMap.set(attr.code, record.id);
  }

  // ── Taste Profiles ──
  const profiles = [
    {
      code: 'AUTHENTIC_VN',
      name: 'Vị chuẩn Việt Nam',
      type: TasteProfileType.COUNTRY,
      countryCode: 'VN',
      dialCode: '+84',
      description: 'Hương vị truyền thống cân bằng, đậm đà nước mắm và rau thơm tươi.',
      defaults: {
        spice_level: 2,
        sweetness: 2,
        sourness: 2,
        fish_sauce_intensity: 3,
        herb_intensity: 4,
        oil_richness: 2,
      },
    },
    {
      code: 'KR_INSPIRED',
      name: 'Khẩu vị Hàn Quốc (Korean-inspired)',
      type: TasteProfileType.COUNTRY,
      countryCode: 'KR',
      dialCode: '+82',
      description: 'Tăng vị cay đậm đà, vị đậm đà vừa phải, giảm bớt mùi mắm nồng.',
      defaults: {
        spice_level: 4,
        sweetness: 2,
        sourness: 3,
        fish_sauce_intensity: 2,
        herb_intensity: 3,
        oil_richness: 3,
      },
    },
    {
      code: 'WESTERN_MILD',
      name: 'Khẩu vị phương Tây dịu nhẹ (Western Mild)',
      type: TasteProfileType.COUNTRY,
      countryCode: 'US',
      dialCode: '+1',
      description: 'Ít cay, dịu mùi nước mắm, rau thơm chọn lọc, vị thanh nhẹ.',
      defaults: {
        spice_level: 1,
        sweetness: 3,
        sourness: 2,
        fish_sauce_intensity: 1,
        herb_intensity: 2,
        oil_richness: 2,
      },
    },
    {
      code: 'JP_DELICATE',
      name: 'Khẩu vị Nhật Bản thanh tao (Japanese Delicate)',
      type: TasteProfileType.COUNTRY,
      countryCode: 'JP',
      dialCode: '+81',
      description: 'Vị thanh ngọt tự nhiên, tối giản độ cay và mắm, giữ trọn hương vị nguyên bản.',
      defaults: {
        spice_level: 0,
        sweetness: 2,
        sourness: 1,
        fish_sauce_intensity: 1,
        herb_intensity: 2,
        oil_richness: 1,
      },
    },
    {
      code: 'FR_BALANCED',
      name: 'Khẩu vị Pháp cân bằng (French Balanced)',
      type: TasteProfileType.COUNTRY,
      countryCode: 'FR',
      dialCode: '+33',
      description: 'Ít cay, vị chua ngọt hài hòa, thảo mộc tươi thanh lịch và độ béo vừa phải.',
      defaults: {
        spice_level: 1,
        sweetness: 2,
        sourness: 2,
        fish_sauce_intensity: 2,
        herb_intensity: 3,
        oil_richness: 2,
      },
    },
  ];

  const profileMap = new Map<string, string>();
  for (const p of profiles) {
    const profile = await prisma.tasteProfile.upsert({
      where: { code: p.code },
      update: {
        name: p.name,
        type: p.type,
        countryCode: p.countryCode,
        dialCode: p.dialCode,
        description: p.description,
      },
      create: {
        code: p.code,
        name: p.name,
        type: p.type,
        countryCode: p.countryCode,
        dialCode: p.dialCode,
        description: p.description,
      },
    });
    profileMap.set(p.code, profile.id);

    for (const [attrCode, val] of Object.entries(p.defaults)) {
      const attrId = attributeMap.get(attrCode);
      if (attrId) {
        await prisma.tasteProfileDefault.upsert({
          where: {
            tasteProfileId_attributeId: {
              tasteProfileId: profile.id,
              attributeId: attrId,
            },
          },
          update: { defaultValue: val },
          create: {
            tasteProfileId: profile.id,
            attributeId: attrId,
            defaultValue: val,
          },
        });
      }
    }
  }

  // ── Allergens & Dietary Tags ──
  const allergensData = [
    { code: 'PEANUT', name: 'Đậu phộng (Peanut)' },
    { code: 'SHELLFISH', name: 'Hải sản có vỏ / Tôm cua (Shellfish)' },
    { code: 'GLUTEN', name: 'Gluten (Lúa mì / Bánh mì)' },
    { code: 'EGG', name: 'Trứng (Egg)' },
    { code: 'SOY', name: 'Đậu nành (Soy)' },
    { code: 'FISH', name: 'Cá / Nước mắm (Fish)' },
    { code: 'DAIRY', name: 'Sữa / Bơ sữa (Dairy)' },
  ];

  const allergenMap = new Map<string, string>();
  for (const a of allergensData) {
    const record = await prisma.allergen.upsert({
      where: { code: a.code },
      update: a,
      create: a,
    });
    allergenMap.set(a.code, record.id);
  }

  const dietaryTagsData = [
    { code: 'VEGETARIAN', name: 'Ăn chay (Vegetarian)' },
    { code: 'VEGAN_OPTION', name: 'Tùy chọn thuần chay (Vegan Option)' },
    { code: 'GLUTEN_FREE_OPTION', name: 'Tùy chọn không Gluten (Gluten-Free Option)' },
    { code: 'DAIRY_FREE', name: 'Không sữa (Dairy-Free)' },
  ];

  const dietaryTagMap = new Map<string, string>();
  for (const dt of dietaryTagsData) {
    const record = await prisma.dietaryTag.upsert({
      where: { code: dt.code },
      update: dt,
      create: dt,
    });
    dietaryTagMap.set(dt.code, record.id);
  }

  // ── Ingredients ──
  const ingredientsData: Array<{
    code: string;
    name: string;
    category: string;
    allergens?: string[];
    dietaryTags?: string[];
  }> = [
    { code: 'BEEF_SLICES', name: 'Thịt bò tươi', category: 'MEAT' },
    { code: 'PORK_GRILLED', name: 'Thịt nướng chả', category: 'MEAT' },
    { code: 'PORK_BELLY', name: 'Thịt heo quay / ba chỉ', category: 'MEAT' },
    { code: 'PORK_SAUSAGE', name: 'Chả lụa / Chả Huế', category: 'MEAT' },
    { code: 'PORK_CHOP', name: 'Sườn cốt lết nướng mật ong', category: 'MEAT' },
    { code: 'SHRIMP', name: 'Tôm tươi hấp', category: 'SEAFOOD', allergens: ['SHELLFISH'] },
    { code: 'CHICKEN', name: 'Thịt gà nướng / luộc', category: 'MEAT' },
    { code: 'TOFU', name: 'Đậu phụ chiên', category: 'VEGETARIAN', allergens: ['SOY'], dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'] },
    { code: 'MUSHROOMS', name: 'Nấm đùi gà & nấm hương', category: 'VEGETABLE', dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'] },
    { code: 'FRIED_EGG', name: 'Trứng ốp la / chả trứng', category: 'EGG', allergens: ['EGG'] },
    { code: 'RICE_NOODLES', name: 'Bánh phở tươi', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'THICK_RICE_NOODLES', name: 'Sợi bún bò to', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'RICE_VERMICELLI', name: 'Bún tươi', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'BROKEN_RICE', name: 'Cơm tấm gạo thơm', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'BAGUETTE', name: 'Bánh mì vỏ giòn', category: 'CARB', allergens: ['GLUTEN'] },
    { code: 'RICE_PAPER', name: 'Bánh tráng dẻo', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'RICE_FLOUR_BATTER', name: 'Bột gạo pha nghệ giòn', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'GLUTEN_FREE_NOODLES', name: 'Bánh phở không Gluten', category: 'CARB', dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'BEEF_BROTH', name: 'Nước dùng xương bò hầm 12h', category: 'BROTH' },
    { code: 'SPICY_BEEF_BROTH', name: 'Nước dùng bò cay hương sả', category: 'BROTH', allergens: ['SHELLFISH', 'FISH'] },
    { code: 'VEGETABLE_BROTH', name: 'Nước dùng rau củ thanh ngọt', category: 'BROTH', dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'GLUTEN_FREE_OPTION', 'DAIRY_FREE'] },
    { code: 'FRESH_CHILI', name: 'Ớt tươi thái lát', category: 'SPICE' },
    { code: 'CHILI_SAUCE', name: 'Tương ớt truyền thống', category: 'SAUCE' },
    { code: 'CHILI_OIL', name: 'Sa tế ớt chưng dầu sả', category: 'SAUCE' },
    { code: 'FISH_SAUCE', name: 'Nước mắm truyền thống', category: 'SAUCE', allergens: ['FISH'] },
    { code: 'DIPPING_SAUCE', name: 'Nước chấm chua ngọt pha sẵn', category: 'SAUCE', allergens: ['FISH'] },
    { code: 'SOY_DIPPING_SAUCE', name: 'Nước tương chay thảo mộc', category: 'SAUCE', allergens: ['SOY', 'GLUTEN'], dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'] },
    { code: 'PEANUT_SAUCE', name: 'Sốt tương đậu phộng béo bùi', category: 'SAUCE', allergens: ['PEANUT'] },
    { code: 'MAYONNAISE', name: 'Sốt Mayonnaise béo ngậy', category: 'SAUCE', allergens: ['EGG', 'DAIRY'] },
    { code: 'VEGAN_MAYONNAISE', name: 'Sốt Mayonnaise thuần chay', category: 'SAUCE', allergens: ['SOY'], dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'] },
    { code: 'PORK_PATE', name: 'Pate gan truyền thống', category: 'MEAT', allergens: ['GLUTEN', 'DAIRY'] },
    { code: 'MUSHROOM_PATE', name: 'Pate nấm chay', category: 'VEGETARIAN', dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'DAIRY_FREE'] },
    { code: 'SCALLION_OIL', name: 'Mỡ hành thơm', category: 'SAUCE' },
    { code: 'THAI_BASIL', name: 'Húng quế', category: 'HERB' },
    { code: 'CILANTRO', name: 'Ngò gai & rau mùi', category: 'HERB' },
    { code: 'MINT', name: 'Rau bạc hà / húng lũi', category: 'HERB' },
    { code: 'SPRING_ONION', name: 'Hành hoa', category: 'HERB' },
    { code: 'FRESH_HERBS', name: 'Rau sống & rau thơm tổng hợp', category: 'HERB' },
    { code: 'BEAN_SPROUTS', name: 'Giá đỗ', category: 'VEGETABLE' },
    { code: 'CUCUMBER', name: 'Dưa chuột tươi', category: 'VEGETABLE' },
    { code: 'ONION', name: 'Hành tây thái mỏng', category: 'VEGETABLE' },
    { code: 'LIME', name: 'Chanh tươi', category: 'FRUIT' },
    { code: 'GARLIC_PICKLED', name: 'Tỏi ngâm giấm', category: 'PICKLE' },
    { code: 'PICKLED_VEGETABLES', name: 'Đồ chua cà rốt củ cải', category: 'PICKLE' },
  ];

  const ingredientMap = new Map<string, string>();
  for (const ing of ingredientsData) {
    const { allergens = [], dietaryTags = [], ...ingFields } = ing;
    const record = await prisma.ingredient.upsert({
      where: { code: ingFields.code },
      update: ingFields,
      create: ingFields,
    });
    ingredientMap.set(ingFields.code, record.id);

    for (const allergenCode of allergens) {
      const allergenId = allergenMap.get(allergenCode);
      if (allergenId) {
        await prisma.ingredientAllergen.upsert({
          where: {
            ingredientId_allergenId: {
              ingredientId: record.id,
              allergenId,
            },
          },
          update: {},
          create: {
            ingredientId: record.id,
            allergenId,
          },
        });
      }
    }

    for (const tagCode of dietaryTags) {
      const dietaryTagId = dietaryTagMap.get(tagCode);
      if (dietaryTagId) {
        await prisma.ingredientDietaryTag.upsert({
          where: {
            ingredientId_dietaryTagId: {
              ingredientId: record.id,
              dietaryTagId,
            },
          },
          update: {},
          create: {
            ingredientId: record.id,
            dietaryTagId,
          },
        });
      }
    }
  }

  // ── Dishes (All 8 Initial MVP Dishes) ──
  const dishesData = [
    {
      slug: 'pho-bo',
      name: 'Phở Bò Hà Nội',
      shortDescription: 'Bánh phở mềm cùng nước dùng hầm xương bò 12 tiếng thơm thảo mộc.',
      description: 'Phở bò truyền thống với nước dùng thanh trong, đậm đà gia vị hoa hồi, quế, thảo quả, phục vụ cùng thịt bò tái mềm thơm.',
      imagePath: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600',
      category: 'NOODLE_SOUP',
      basePrice: BigInt(65000),
      prepTimeMinutes: 15,
      tasteConfigs: [
        {
          code: 'spice_level',
          baseValue: 1,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Không dùng ớt tươi hoặc sa tế', kitchenInstruction: 'No chili', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Hơi cay', customerDescription: 'Vài lát ớt tươi mỏng', kitchenInstruction: '1 chili slice', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Ớt tươi và một chút tương ớt', kitchenInstruction: '1 spoon chili paste', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Cay nhiều', customerDescription: 'Cay nồng với sa tế ớt hiểm', kitchenInstruction: 'Extra hot chili paste', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'fish_sauce_intensity',
          baseValue: 1,
          minValue: 0,
          maxValue: 2,
          options: [
            { value: 0, customerLabel: 'Không mắm', customerDescription: 'Dùng muối biển thanh dịu', kitchenInstruction: 'No fish sauce', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Mắm nhẹ', customerDescription: 'Nêm mắm vừa phải', kitchenInstruction: 'Light fish sauce', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Thêm nước mắm', customerDescription: 'Phục vụ chén mắm cốt riêng', kitchenInstruction: 'Fish sauce on side', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'herb_intensity',
          baseValue: 3,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không rau thơm', customerDescription: 'Không hành hoa, ngò gai', kitchenInstruction: 'No herbs/scallions', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ rắc chút hành hoa', kitchenInstruction: 'Light scallions only', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Vừa đủ rau thơm', customerDescription: 'Hành hoa, rau mùi, húng quế cân bằng', kitchenInstruction: 'Standard herb set', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Thêm đĩa rau thơm và húng quế tươi', kitchenInstruction: 'Extra herb set', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sourness',
          baseValue: 1,
          minValue: 0,
          maxValue: 3,
          options: [
            { value: 0, customerLabel: 'Không chanh', customerDescription: 'Giữ nguyên vị ngọt thanh của nước dùng', kitchenInstruction: 'No lime', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Chua nhẹ', customerDescription: '1 lát chanh tươi', kitchenInstruction: '1 lime wedge', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Chua thanh', customerDescription: 'Thêm 2 lát chanh tươi', kitchenInstruction: '2 lime wedges', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'BEEF_SLICES', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 3, unit: 'phần', priceDelta: BigInt(25000), adjustable: true },
        { code: 'RICE_NOODLES', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'BEEF_BROTH', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'FISH_SAUCE', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'FRESH_CHILI', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 3, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'THAI_BASIL', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'đĩa', priceDelta: BigInt(0), adjustable: true },
        { code: 'BEAN_SPROUTS', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'BEEF_SLICES', substitute: 'TOFU', reason: 'Tùy chọn ăn chay', priceDelta: BigInt(-10000), kitchen: 'Thay thịt bò bằng đậu phụ chiên' },
        { original: 'BEEF_SLICES', substitute: 'MUSHROOMS', reason: 'Tùy chọn thanh đạm với nấm', priceDelta: BigInt(-5000), kitchen: 'Thay thịt bò bằng nấm đùi gà & nấm hương' },
        { original: 'RICE_NOODLES', substitute: 'GLUTEN_FREE_NOODLES', reason: 'Không Gluten', priceDelta: BigInt(5000), kitchen: 'Dùng bánh phở kiểm định không Gluten' },
      ],
    },
    {
      slug: 'bun-bo-hue',
      name: 'Bún Bò Huế Cố Đô',
      shortDescription: 'Sợi bún to đậm đà trong nước dùng cay nồng hương sả, mắm ruốc và thịt bò bắp hoa.',
      description: 'Đặc sản cố đô Huế với nước dùng ninh từ xương bò và giò heo, thơm nồng mùi sả cây, mắm ruốc Huế và sa tế ớt chưng. Ăn kèm bắp bò thái mỏng, chả Huế và rau sống thái rối.',
      imagePath: 'https://images.unsplash.com/photo-1576577445504-6af96477db52?w=600',
      category: 'NOODLE_SOUP',
      basePrice: BigInt(70000),
      prepTimeMinutes: 18,
      tasteConfigs: [
        {
          code: 'spice_level',
          baseValue: 4,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Cay nhẹ (Ít sa tế)', customerDescription: 'Giảm tối đa ớt chưng, giữ vị sả thanh', kitchenInstruction: 'Minimal chili oil', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Sa tế ớt vừa phải dễ ăn', kitchenInstruction: 'Medium chili oil', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Cay chuẩn Huế', customerDescription: 'Đậm đà sa tế sả ớt truyền thống', kitchenInstruction: 'Standard Hue chili oil', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Siêu cay', customerDescription: 'Thêm nhiều sa tế và ớt hiểm tươi', kitchenInstruction: 'Extra Hue chili saté', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'herb_intensity',
          baseValue: 3,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không rau sống', customerDescription: 'Không hành ngò và rau ghém', kitchenInstruction: 'No herbs/banana blossom', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Đầy đủ rau ghém', customerDescription: 'Hoa chuối, rau muống chẻ, rau thơm', kitchenInstruction: 'Standard Hue herbs', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Thêm đĩa rau ghém tươi lớn', kitchenInstruction: 'Extra herbs', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'fish_sauce_intensity',
          baseValue: 3,
          minValue: 1,
          maxValue: 4,
          options: [
            { value: 1, customerLabel: 'Vị thanh nhẹ', customerDescription: 'Giảm mắm ruốc cho thực khách mới', kitchenInstruction: 'Light shrimp paste seasoning', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Chuẩn vị cố đô', customerDescription: 'Hài hòa hương mắm ruốc Huế', kitchenInstruction: 'Standard Hue seasoning', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Đậm đà', customerDescription: 'Thêm chút nước mắm ớt riêng', kitchenInstruction: 'Extra seasoning on side', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sourness',
          baseValue: 1,
          minValue: 0,
          maxValue: 3,
          options: [
            { value: 0, customerLabel: 'Không chanh', customerDescription: 'Không vắt chanh', kitchenInstruction: 'No lime', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Chua nhẹ', customerDescription: '1 lát chanh tươi', kitchenInstruction: '1 lime wedge', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Chua đậm', customerDescription: '2 lát chanh tươi', kitchenInstruction: '2 lime wedges', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'BEEF_SLICES', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 3, unit: 'phần', priceDelta: BigInt(25000), adjustable: true },
        { code: 'THICK_RICE_NOODLES', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'SPICY_BEEF_BROTH', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'PORK_SAUSAGE', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(15000), adjustable: true },
        { code: 'CHILI_OIL', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 3, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'FRESH_HERBS', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'đĩa', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'BEEF_SLICES', substitute: 'TOFU', reason: 'Tùy chọn thay thế bằng đậu phụ', priceDelta: BigInt(-10000), kitchen: 'Thay thịt bò bằng đậu phụ chiên' },
        { original: 'PORK_SAUSAGE', substitute: 'TOFU', reason: 'Bỏ chả heo thêm đậu phụ', priceDelta: BigInt(0), kitchen: 'Bỏ chả Huế, thêm đậu phụ' },
      ],
    },
    {
      slug: 'bun-cha',
      name: 'Bún Chả Hà Nội',
      shortDescription: 'Thịt heo nướng than hoa thơm lừng ăn kèm bún tươi và nước chấm chua ngọt.',
      description: 'Chả miếng và chả viên nướng xém cạnh, thả vào bát nước mắm pha chua ngọt có đu đủ xanh, cà rốt giòn rụm.',
      imagePath: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=600',
      category: 'NOODLE',
      basePrice: BigInt(60000),
      prepTimeMinutes: 12,
      tasteConfigs: [
        {
          code: 'sweetness',
          baseValue: 3,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Ngọt thanh nhẹ', customerDescription: 'Giảm bớt đường trong nước chấm', kitchenInstruction: 'Light sweet dipping', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Vừa vặn truyền thống', customerDescription: 'Nước chấm chua ngọt chuẩn Hà Nội', kitchenInstruction: 'Standard sweet dipping', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Ngọt đậm', customerDescription: 'Nước chấm thiên ngọt kiểu miền Nam', kitchenInstruction: 'Extra sweet dipping', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sourness',
          baseValue: 3,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Chua dịu', customerDescription: 'Ít giấm/chanh', kitchenInstruction: 'Mild sour', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Chua thanh vừa miệng', customerDescription: 'Cân bằng giấm tỏi và đu đủ ngâm', kitchenInstruction: 'Standard sour', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Chua đậm', customerDescription: 'Thêm giấm tỏi và nộm đu đủ chua dịu', kitchenInstruction: 'Extra sour', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'fish_sauce_intensity',
          baseValue: 4,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Mắm nhẹ', customerDescription: 'Pha loãng thanh dịu', kitchenInstruction: 'Light fish sauce dipping', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Chuẩn vị truyền thống', customerDescription: 'Đậm vị nước mắm ấm nóng', kitchenInstruction: 'Standard dipping broth', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Đậm đà', customerDescription: 'Nước mắm cốt đậm vị', kitchenInstruction: 'Extra fish sauce', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'spice_level',
          baseValue: 1,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Không dùng ớt trong nước chấm', kitchenInstruction: 'No chili', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Ít ớt tươi thái lát', kitchenInstruction: 'Light chili', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Ớt tươi băm trong nước chấm', kitchenInstruction: 'Medium chili', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Cay nhiều', customerDescription: 'Thêm nhiều ớt hiểm', kitchenInstruction: 'Extra hot chili', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'herb_intensity',
          baseValue: 4,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không rau sống', customerDescription: 'Không rau kinh giới, tía tô', kitchenInstruction: 'No herbs', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ xà lách giòn', kitchenInstruction: 'Lettuce only', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Kinh giới, tía tô, xà lách chuẩn Hà Nội', kitchenInstruction: 'Full Hanoi herb platter', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Thêm đĩa rau sống lớn', kitchenInstruction: 'Extra herb platter', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'PORK_GRILLED', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 2, unit: 'suất', priceDelta: BigInt(25000), adjustable: true },
        { code: 'RICE_VERMICELLI', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'DIPPING_SAUCE', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 2, unit: 'bát', priceDelta: BigInt(0), adjustable: true },
        { code: 'FRESH_CHILI', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 3, unit: 'đĩa', priceDelta: BigInt(0), adjustable: true },
        { code: 'FRESH_HERBS', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 3, unit: 'đĩa', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'PORK_GRILLED', substitute: 'TOFU', reason: 'Tùy chọn chay', priceDelta: BigInt(-15000), kitchen: 'Thay chả nướng bằng chả đậu chiên sốt thơm' },
        { original: 'DIPPING_SAUCE', substitute: 'SOY_DIPPING_SAUCE', reason: 'Thuần chay không nước mắm', priceDelta: BigInt(0), kitchen: 'Dùng nước tương chay thảo mộc thay nước mắm' },
      ],
    },
    {
      slug: 'banh-mi',
      name: 'Bánh Mì Kẹp Đặc Biệt',
      shortDescription: 'Vỏ bánh giòn rụm kẹp pate béo ngậy, thịt xá xíu, đồ chua và rau thơm.',
      description: 'Món ăn đường phố biểu tượng của Việt Nam với lớp pate gan thủ công, thịt ba chỉ, dưa chuột và sốt ớt tươi.',
      imagePath: 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?w=600',
      category: 'SANDWICH',
      basePrice: BigInt(35000),
      prepTimeMinutes: 5,
      tasteConfigs: [
        {
          code: 'spice_level',
          baseValue: 2,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Không ớt, không sốt cay', kitchenInstruction: 'No chili/spicy sauce', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Cay nhẹ', customerDescription: 'Một đường tương ớt', kitchenInstruction: 'Mild chili sauce', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Ớt tươi thái lát + tương ớt cay', kitchenInstruction: 'Fresh chili + hot sauce', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'herb_intensity',
          baseValue: 3,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không rau mùi', customerDescription: 'Bỏ hoàn toàn rau mùi & hành lá', kitchenInstruction: 'No cilantro', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Vừa đủ rau mùi', customerDescription: 'Rau mùi tươi và dưa chuột giòn', kitchenInstruction: 'Standard cilantro', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều rau mùi', customerDescription: 'Thêm nhiều rau mùi thơm', kitchenInstruction: 'Extra cilantro', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sweetness',
          baseValue: 2,
          minValue: 0,
          maxValue: 4,
          options: [
            { value: 0, customerLabel: 'Không đồ chua ngọt', customerDescription: 'Giảm đồ chua', kitchenInstruction: 'No pickles', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Cân bằng vừa vặn', customerDescription: 'Đồ chua cà rốt củ cải chuẩn vị', kitchenInstruction: 'Standard pickles', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Thêm đồ chua ngọt', customerDescription: 'Nhiều đồ chua giòn ngọt', kitchenInstruction: 'Extra pickles', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'oil_richness',
          baseValue: 3,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Ít béo thanh nhẹ', customerDescription: 'Ít sốt bơ trứng và pate', kitchenInstruction: 'Light pate & mayo', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Béo vừa chuẩn vị', customerDescription: 'Pate gan và sốt bơ vừa phải', kitchenInstruction: 'Standard pate & mayo', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Béo ngậy đặc biệt', customerDescription: 'Thêm nhiều pate và mayonnaise', kitchenInstruction: 'Extra pate & mayo', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'PORK_BELLY', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 2, unit: 'phần', priceDelta: BigInt(15000), adjustable: true },
        { code: 'BAGUETTE', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'ổ', priceDelta: BigInt(0), adjustable: false },
        { code: 'PORK_PATE', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'MAYONNAISE', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'CILANTRO', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'PORK_BELLY', substitute: 'TOFU', reason: 'Chay thanh đạm', priceDelta: BigInt(-5000), kitchen: 'Thay thịt bằng đậu sốt nấm' },
        { original: 'PORK_BELLY', substitute: 'CHICKEN', reason: 'Không ăn thịt heo', priceDelta: BigInt(0), kitchen: 'Thay thịt heo bằng thịt gà nướng xé' },
        { original: 'PORK_PATE', substitute: 'MUSHROOM_PATE', reason: 'Pate nấm chay không sữa', priceDelta: BigInt(0), kitchen: 'Thay pate gan bằng pate nấm chay' },
        { original: 'MAYONNAISE', substitute: 'VEGAN_MAYONNAISE', reason: 'Thuần chay không trứng sữa', priceDelta: BigInt(0), kitchen: 'Dùng sốt mayonnaise thuần chay' },
      ],
    },
    {
      slug: 'com-tam',
      name: 'Cơm Tấm Sườn Bì Chả',
      shortDescription: 'Hạt gạo tấm dẻo thơm ăn cùng sườn cốt lết nướng mật ong, bì sợi và chả trứng hấp.',
      description: 'Món cơm trứ danh Sài Gòn với miếng sườn cốt lết ướp mật ong sả tỏi nướng than thơm lừng, mỡ hành xanh mướt, đồ chua và nước mắm kẹo chua ngọt.',
      imagePath: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600',
      category: 'RICE',
      basePrice: BigInt(70000),
      prepTimeMinutes: 20,
      tasteConfigs: [
        {
          code: 'sweetness',
          baseValue: 3,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Ngọt nhẹ', customerDescription: 'Nước mắm ít đường thanh vị', kitchenInstruction: 'Light sweet fish sauce', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Ngọt dịu Sài Gòn', customerDescription: 'Nước mắm kẹo chua ngọt chuẩn vị', kitchenInstruction: 'Standard Saigon fish sauce', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Ngọt đậm', customerDescription: 'Thiên ngọt đậm kiểu miền Nam', kitchenInstruction: 'Extra sweet fish sauce', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sourness',
          baseValue: 2,
          minValue: 0,
          maxValue: 4,
          options: [
            { value: 0, customerLabel: 'Không chua', customerDescription: 'Không đồ chua và chanh', kitchenInstruction: 'No pickles/lime', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Chua dịu', customerDescription: 'Hài hòa cùng đồ chua', kitchenInstruction: 'Standard pickles', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Chua thanh', customerDescription: 'Thêm chanh và đồ chua giòn', kitchenInstruction: 'Extra pickles & lime', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'fish_sauce_intensity',
          baseValue: 4,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Mắm nhẹ', customerDescription: 'Pha loãng thanh dịu', kitchenInstruction: 'Light fish sauce', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Chuẩn vị cơm tấm', customerDescription: 'Nước mắm sánh kẹo đậm đà', kitchenInstruction: 'Standard com tam sauce', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Đậm đà', customerDescription: 'Thêm chén nước mắm ớt riêng', kitchenInstruction: 'Extra fish sauce cup', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'spice_level',
          baseValue: 1,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Nước mắm tỏi không ớt', kitchenInstruction: 'No chili', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Vài lát ớt tươi', kitchenInstruction: 'Light chili', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Cay đậm', customerDescription: 'Nhiều ớt băm trong nước mắm', kitchenInstruction: 'Extra chopped chili', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'oil_richness',
          baseValue: 4,
          minValue: 2,
          maxValue: 5,
          options: [
            { value: 2, customerLabel: 'Ít mỡ hành', customerDescription: 'Rưới nhẹ mỡ hành thanh vị', kitchenInstruction: 'Light scallion oil', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Chuẩn vị béo thơm', customerDescription: 'Đủ mỡ hành trên sườn và cơm', kitchenInstruction: 'Standard scallion oil', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều mỡ hành', customerDescription: 'Thêm chén mỡ hành thơm béo', kitchenInstruction: 'Extra scallion oil', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'PORK_CHOP', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 2, unit: 'miếng', priceDelta: BigInt(30000), adjustable: true },
        { code: 'BROKEN_RICE', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'FISH_SAUCE', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'chén', priceDelta: BigInt(0), adjustable: true },
        { code: 'SCALLION_OIL', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'FRIED_EGG', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 1, unit: 'quả', priceDelta: BigInt(10000), adjustable: true },
      ],
      substitutions: [
        { original: 'PORK_CHOP', substitute: 'CHICKEN', reason: 'Không ăn thịt heo', priceDelta: BigInt(0), kitchen: 'Thay sườn heo bằng đùi gà nướng mật ong' },
        { original: 'PORK_CHOP', substitute: 'TOFU', reason: 'Tùy chọn ăn chay', priceDelta: BigInt(-15000), kitchen: 'Thay sườn bằng đậu phụ nướng sả' },
        { original: 'FISH_SAUCE', substitute: 'SOY_DIPPING_SAUCE', reason: 'Thuần chay không nước mắm', priceDelta: BigInt(0), kitchen: 'Dùng nước tương chay thảo mộc' },
      ],
    },
    {
      slug: 'goi-cuon',
      name: 'Gỏi Cuốn Tôm Thịt',
      shortDescription: 'Bánh tráng dẻo cuốn tôm tươi, thịt ba chỉ, bún và rau thơm, chấm sốt tương đậu phộng.',
      description: 'Khai vị thanh mát chuẩn Việt với bánh tráng mỏng dẻo cuốn tôm sú đỏ au, thịt ba chỉ luộc mềm, bún tươi, hẹ và rau thơm, dùng kèm sốt tương đậu phộng béo bùi.',
      imagePath: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=600',
      category: 'APPETIZER',
      basePrice: BigInt(50000),
      prepTimeMinutes: 12,
      tasteConfigs: [
        {
          code: 'herb_intensity',
          baseValue: 4,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ dùng xà lách và dưa chuột', kitchenInstruction: 'Lettuce & cucumber only', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Bạc hà, rau mùi, hẹ tươi', kitchenInstruction: 'Standard fresh herbs', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Tăng cường rau thơm thanh mát', kitchenInstruction: 'Extra mint & herbs', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sweetness',
          baseValue: 2,
          minValue: 0,
          maxValue: 4,
          options: [
            { value: 0, customerLabel: 'Ít ngọt', customerDescription: 'Giảm đường trong sốt chấm', kitchenInstruction: 'Low sugar sauce', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Ngọt thanh vừa vặn', customerDescription: 'Cân bằng bùi ngọt', kitchenInstruction: 'Standard dipping sauce', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Ngọt đậm', customerDescription: 'Tương chấm đậm ngọt', kitchenInstruction: 'Sweet hoisin peanut sauce', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'spice_level',
          baseValue: 1,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Không tương ớt', kitchenInstruction: 'No chili', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Chút tương ớt dịu', kitchenInstruction: 'Mild chili in sauce', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Thêm ớt xay và tương ớt', kitchenInstruction: 'Extra chili on side', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'oil_richness',
          baseValue: 1,
          minValue: 0,
          maxValue: 2,
          options: [
            { value: 0, customerLabel: 'Không sốt đậu phộng', customerDescription: 'Đổi sang nước chấm chua ngọt hoặc nước tương', kitchenInstruction: 'No peanut sauce', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Sốt đậu phộng vừa', customerDescription: '1 chén sốt tương đậu phộng tiêu chuẩn', kitchenInstruction: 'Standard peanut sauce', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Thêm sốt đậu phộng', customerDescription: '2 chén sốt béo bùi', kitchenInstruction: 'Extra peanut sauce', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'SHRIMP', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 2, unit: 'phần', priceDelta: BigInt(20000), adjustable: true },
        { code: 'PORK_BELLY', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'RICE_PAPER', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'PEANUT_SAUCE', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'chén', priceDelta: BigInt(5000), adjustable: true },
        { code: 'MINT', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'SHRIMP', substitute: 'TOFU', reason: 'Ăn chay hoặc dị ứng hải sản', priceDelta: BigInt(-10000), kitchen: 'Thay tôm bằng đậu phụ chiên giòn' },
        { original: 'SHRIMP', substitute: 'CHICKEN', reason: 'Dị ứng tôm / hải sản có vỏ', priceDelta: BigInt(0), kitchen: 'Thay tôm bằng thịt gà xé' },
        { original: 'PEANUT_SAUCE', substitute: 'SOY_DIPPING_SAUCE', reason: 'Tránh dị ứng đậu phộng', priceDelta: BigInt(0), kitchen: 'Thay sốt đậu phộng bằng nước tương thảo mộc' },
      ],
    },
    {
      slug: 'banh-xeo',
      name: 'Bánh Xèo Giòn Rụm',
      shortDescription: 'Vỏ bánh bột gạo nghệ vàng ươm giòn tan nhân tôm thịt giá đỗ, cuốn rau sống chấm mắm chua ngọt.',
      description: 'Bánh xèo miền Trung - Nam đổ chảo gang nóng giòn rụm với bột gạo pha nước cốt dừa và tinh bột nghệ, nhân tôm tươi, thịt ba chỉ và giá đỗ ngọt thanh.',
      imagePath: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600',
      category: 'APPETIZER',
      basePrice: BigInt(65000),
      prepTimeMinutes: 22,
      tasteConfigs: [
        {
          code: 'oil_richness',
          baseValue: 4,
          minValue: 3,
          maxValue: 5,
          options: [
            { value: 3, customerLabel: 'Giòn ráo dầu', customerDescription: 'Chiên ít dầu tối đa, thấm giấy kỹ', kitchenInstruction: 'Light oil, extra crisp & drained', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Giòn rụm chuẩn vị', customerDescription: 'Vỏ bánh vàng giòn truyền thống', kitchenInstruction: 'Standard crispy fry', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Giòn béo đậm đà', customerDescription: 'Chiên giòn rụm đậm vị cốt dừa', kitchenInstruction: 'Rich coconut crispy fry', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'herb_intensity',
          baseValue: 4,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Ít rau cuốn', customerDescription: 'Chỉ kèm cải xanh và xà lách', kitchenInstruction: 'Light greens', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Đầy đủ rau cuốn', customerDescription: 'Cải bẹ xanh, xà lách, diếp cá, rau thơm', kitchenInstruction: 'Full wrap greens platter', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Nhiều rau cuốn', customerDescription: 'Thêm mẹt rau cuốn tươi lớn', kitchenInstruction: 'Extra wrap greens platter', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sweetness',
          baseValue: 2,
          minValue: 0,
          maxValue: 4,
          options: [
            { value: 0, customerLabel: 'Ít ngọt', customerDescription: 'Nước chấm giảm đường', kitchenInstruction: 'Low sugar dipping sauce', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Vừa miệng', customerDescription: 'Nước mắm chua ngọt hài hòa', kitchenInstruction: 'Standard dipping sauce', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Ngọt đậm', customerDescription: 'Nước chấm thiên ngọt miền Nam', kitchenInstruction: 'Sweet southern dipping sauce', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sourness',
          baseValue: 3,
          minValue: 1,
          maxValue: 5,
          options: [
            { value: 1, customerLabel: 'Chua nhẹ', customerDescription: 'Ít chanh giấm', kitchenInstruction: 'Mild sour dipping', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Chua thanh vừa vặn', customerDescription: 'Cân bằng chua ngọt giải ngấy', kitchenInstruction: 'Standard sour dipping', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Chua đậm', customerDescription: 'Thêm đồ chua và chanh tươi', kitchenInstruction: 'Extra tangy pickles', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'spice_level',
          baseValue: 1,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Không ớt', kitchenInstruction: 'No chili', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Ít ớt tươi thái lát', kitchenInstruction: 'Light chili', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Thêm ớt băm vào nước chấm', kitchenInstruction: 'Extra chili', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'SHRIMP', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 2, unit: 'phần', priceDelta: BigInt(20000), adjustable: true },
        { code: 'PORK_BELLY', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'RICE_FLOUR_BATTER', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'cái', priceDelta: BigInt(0), adjustable: false },
        { code: 'DIPPING_SAUCE', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'chén', priceDelta: BigInt(0), adjustable: true },
        { code: 'BEAN_SPROUTS', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'FRESH_HERBS', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 3, unit: 'đĩa', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'SHRIMP', substitute: 'TOFU', reason: 'Tùy chọn ăn chay & không hải sản', priceDelta: BigInt(-10000), kitchen: 'Thay tôm thịt bằng nấm & đậu phụ chay' },
        { original: 'DIPPING_SAUCE', substitute: 'SOY_DIPPING_SAUCE', reason: 'Thuần chay không nước mắm', priceDelta: BigInt(0), kitchen: 'Dùng nước tương chay thảo mộc' },
      ],
    },
    {
      slug: 'pho-chay',
      name: 'Phở Chay Thanh Đạm',
      shortDescription: 'Nước dùng rau củ quả hầm ngọt tự nhiên cùng nấm hương, đậu phụ chiên vàng và thảo mộc.',
      description: 'Nước dùng thuần chay hầm từ củ cải trắng, mía lau, táo đỏ, nấm hương khô và hồi quế thơm thanh khiết. Phục vụ cùng bánh phở mềm, đậu phụ chiên giòn và các loại nấm tươi.',
      imagePath: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600',
      category: 'NOODLE_SOUP',
      basePrice: BigInt(60000),
      prepTimeMinutes: 15,
      tasteConfigs: [
        {
          code: 'spice_level',
          baseValue: 1,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không cay', customerDescription: 'Thanh tịnh không ớt', kitchenInstruction: 'No chili', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Hơi cay', customerDescription: 'Vài lát ớt tươi', kitchenInstruction: '1 chili slice', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Thêm sa tế ớt chay', kitchenInstruction: 'Vegan chili saté', priceDelta: BigInt(0) },
            { value: 5, customerLabel: 'Cay nhiều', customerDescription: 'Cay nồng ớt hiểm và sa tế chay', kitchenInstruction: 'Extra hot vegan saté', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'herb_intensity',
          baseValue: 4,
          minValue: 0,
          maxValue: 5,
          options: [
            { value: 0, customerLabel: 'Không rau thơm', customerDescription: 'Không hành ngò (phù hợp chay trường)', kitchenInstruction: 'No scallions/herbs', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ rau mùi nhẹ', kitchenInstruction: 'Light cilantro only', priceDelta: BigInt(0) },
            { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Ngò gai, húng quế, hành hoa tươi', kitchenInstruction: 'Full herb set', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sourness',
          baseValue: 1,
          minValue: 0,
          maxValue: 3,
          options: [
            { value: 0, customerLabel: 'Không chanh', customerDescription: 'Giữ trọn vị ngọt củ quả', kitchenInstruction: 'No lime', priceDelta: BigInt(0) },
            { value: 1, customerLabel: 'Chua nhẹ', customerDescription: '1 lát chanh tươi', kitchenInstruction: '1 lime wedge', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Chua thanh', customerDescription: '2 lát chanh tươi', kitchenInstruction: '2 lime wedges', priceDelta: BigInt(0) },
          ],
        },
        {
          code: 'sweetness',
          baseValue: 2,
          minValue: 1,
          maxValue: 3,
          options: [
            { value: 1, customerLabel: 'Thanh đạm ít ngọt', customerDescription: 'Giảm ngọt tự nhiên', kitchenInstruction: 'Light sweet vegetable broth', priceDelta: BigInt(0) },
            { value: 2, customerLabel: 'Ngọt thanh rau củ', customerDescription: 'Chuẩn vị nước dùng nấm & củ cải', kitchenInstruction: 'Standard vegetable broth', priceDelta: BigInt(0) },
            { value: 3, customerLabel: 'Ngọt dịu hơn', customerDescription: 'Thêm chút nước dùng táo đỏ mía lau', kitchenInstruction: 'Rich sweet red-date broth', priceDelta: BigInt(0) },
          ],
        },
      ],
      ingredients: [
        { code: 'RICE_NOODLES', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'VEGETABLE_BROTH', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 1, unit: 'phần', priceDelta: BigInt(0), adjustable: false },
        { code: 'TOFU', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 3, unit: 'phần', priceDelta: BigInt(15000), adjustable: true },
        { code: 'MUSHROOMS', role: IngredientRole.REQUIRED, defaultQty: 1, minQty: 1, maxQty: 3, unit: 'phần', priceDelta: BigInt(15000), adjustable: true },
        { code: 'FRESH_CHILI', role: IngredientRole.OPTIONAL, defaultQty: 1, minQty: 0, maxQty: 3, unit: 'phần', priceDelta: BigInt(0), adjustable: true },
        { code: 'THAI_BASIL', role: IngredientRole.REMOVABLE, defaultQty: 1, minQty: 0, maxQty: 2, unit: 'đĩa', priceDelta: BigInt(0), adjustable: true },
      ],
      substitutions: [
        { original: 'TOFU', substitute: 'MUSHROOMS', reason: 'Tránh dị ứng đậu nành (Soy-free)', priceDelta: BigInt(0), kitchen: 'Bỏ đậu phụ, tăng gấp đôi nấm đùi gà & nấm hương' },
      ],
    },
  ];

  const dishMap = new Map<string, { id: string; slug: string; name: string; category: string; basePriceMinor: bigint }>();
  for (const d of dishesData) {
    const dish = await prisma.dish.upsert({
      where: { slug: d.slug },
      update: {
        name: d.name,
        description: d.description,
        imagePath: d.imagePath,
        category: d.category,
        basePriceMinor: d.basePrice,
        prepTimeMinutes: d.prepTimeMinutes,
      },
      create: {
        slug: d.slug,
        name: d.name,
        description: d.description,
        imagePath: d.imagePath,
        category: d.category,
        basePriceMinor: d.basePrice,
        prepTimeMinutes: d.prepTimeMinutes,
      },
    });
    dishMap.set(d.slug, dish);

    // Taste configs
    for (const tc of d.tasteConfigs) {
      const attrId = attributeMap.get(tc.code);
      if (!attrId) continue;

      const config = await prisma.dishTasteConfiguration.upsert({
        where: {
          dishId_attributeId: {
            dishId: dish.id,
            attributeId: attrId,
          },
        },
        update: {
          baseValue: tc.baseValue,
          minValue: tc.minValue,
          maxValue: tc.maxValue,
        },
        create: {
          dishId: dish.id,
          attributeId: attrId,
          baseValue: tc.baseValue,
          minValue: tc.minValue,
          maxValue: tc.maxValue,
        },
      });

      for (const opt of tc.options) {
        await prisma.dishTasteOption.upsert({
          where: {
            dishTasteConfigId_value: {
              dishTasteConfigId: config.id,
              value: opt.value,
            },
          },
          update: {
            customerLabel: opt.customerLabel,
            customerDescription: opt.customerDescription,
            kitchenInstruction: opt.kitchenInstruction,
            priceDelta: opt.priceDelta,
          },
          create: {
            dishTasteConfigId: config.id,
            value: opt.value,
            customerLabel: opt.customerLabel,
            customerDescription: opt.customerDescription,
            kitchenInstruction: opt.kitchenInstruction,
            priceDelta: opt.priceDelta,
          },
        });
      }
    }

    // Dish ingredients
    for (const ing of d.ingredients) {
      const ingId = ingredientMap.get(ing.code);
      if (!ingId) continue;

      await prisma.dishIngredient.upsert({
        where: {
          dishId_ingredientId: {
            dishId: dish.id,
            ingredientId: ingId,
          },
        },
        update: {
          role: ing.role,
          defaultQuantity: ing.defaultQty,
          minQuantity: ing.minQty,
          maxQuantity: ing.maxQty,
          unit: ing.unit,
          priceDeltaPerStep: ing.priceDelta,
          isQuantityAdjustable: ing.adjustable,
        },
        create: {
          dishId: dish.id,
          ingredientId: ingId,
          role: ing.role,
          defaultQuantity: ing.defaultQty,
          minQuantity: ing.minQty,
          maxQuantity: ing.maxQty,
          unit: ing.unit,
          priceDeltaPerStep: ing.priceDelta,
          isQuantityAdjustable: ing.adjustable,
        },
      });
    }

    // Dish substitutions
    for (const sub of d.substitutions) {
      const origId = ingredientMap.get(sub.original);
      const repId = ingredientMap.get(sub.substitute);
      if (!origId || !repId) continue;

      await prisma.dishIngredientSubstitution.upsert({
        where: {
          dishId_originalIngredientId_substituteIngredientId: {
            dishId: dish.id,
            originalIngredientId: origId,
            substituteIngredientId: repId,
          },
        },
        update: {
          reason: sub.reason,
          priceDelta: sub.priceDelta,
          kitchenInstruction: sub.kitchen,
        },
        create: {
          dishId: dish.id,
          originalIngredientId: origId,
          substituteIngredientId: repId,
          reason: sub.reason,
          priceDelta: sub.priceDelta,
          kitchenInstruction: sub.kitchen,
        },
      });
    }
  }

  // ── Demo Users ──
  const demoPasswordHash = await bcrypt.hash('password123', 10);
  const demoUsersData = [
    {
      email: 'demo@vietnamesefood.com',
      name: 'Nguyễn Văn Demo',
      phone: '+84912345678',
      role: UserRole.CUSTOMER,
      nationality: 'Vietnam',
      preferredTasteProfileCode: 'AUTHENTIC_VN',
      tastePreferences: JSON.stringify({
        spice_level: 3,
        sweetness: 2,
        sourness: 2,
        fish_sauce_intensity: 3,
        herb_intensity: 4,
        oil_richness: 2,
      }),
      dietaryRestrictions: JSON.stringify([]),
    },
    {
      email: 'staff@vietnamesefood.com',
      name: 'Trần Bếp Trưởng',
      phone: '+84988776655',
      role: UserRole.STAFF,
      nationality: 'Vietnam',
      preferredTasteProfileCode: 'AUTHENTIC_VN',
      tastePreferences: JSON.stringify({
        spice_level: 2,
        sweetness: 2,
        sourness: 2,
        fish_sauce_intensity: 3,
        herb_intensity: 3,
        oil_richness: 2,
      }),
      dietaryRestrictions: JSON.stringify([]),
    },
    {
      email: 'tourist@example.com',
      name: 'Kim Min-Jun',
      phone: '+821012345678',
      role: UserRole.CUSTOMER,
      nationality: 'South Korea',
      preferredTasteProfileCode: 'KR_INSPIRED',
      tastePreferences: JSON.stringify({
        spice_level: 4,
        sweetness: 2,
        sourness: 3,
        fish_sauce_intensity: 2,
        herb_intensity: 3,
        oil_richness: 3,
      }),
      dietaryRestrictions: JSON.stringify([]),
    },
    {
      email: 'user@example.com',
      name: 'Alex Johnson',
      phone: '+14155552671',
      role: UserRole.CUSTOMER,
      nationality: 'United States',
      preferredTasteProfileCode: 'WESTERN_MILD',
      tastePreferences: JSON.stringify({
        spice_level: 1,
        sweetness: 3,
        sourness: 2,
        fish_sauce_intensity: 1,
        herb_intensity: 2,
        oil_richness: 2,
      }),
      dietaryRestrictions: JSON.stringify([]),
    },
    {
      email: 'customer@demo.com',
      name: 'Demo Customer',
      phone: '+84901112233',
      role: UserRole.CUSTOMER,
      nationality: 'Vietnam',
      preferredTasteProfileCode: 'AUTHENTIC_VN',
      tastePreferences: JSON.stringify({
        spice_level: 2,
        sweetness: 2,
        sourness: 2,
        fish_sauce_intensity: 3,
        herb_intensity: 4,
        oil_richness: 2,
      }),
      dietaryRestrictions: JSON.stringify([]),
    },
    {
      email: 'staff@demo.com',
      name: 'Demo Staff',
      phone: '+84909998877',
      role: UserRole.STAFF,
      nationality: 'Vietnam',
      preferredTasteProfileCode: 'AUTHENTIC_VN',
      tastePreferences: JSON.stringify({
        spice_level: 2,
        sweetness: 2,
        sourness: 2,
        fish_sauce_intensity: 3,
        herb_intensity: 3,
        oil_richness: 2,
      }),
      dietaryRestrictions: JSON.stringify([]),
    },
  ];

  const userMap = new Map<string, string>();
  for (const u of demoUsersData) {
    const profileId = profileMap.get(u.preferredTasteProfileCode) ?? null;
    const record = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        phone: u.phone,
        passwordHash: demoPasswordHash,
        role: u.role,
        nationality: u.nationality,
        preferredTasteProfileId: profileId,
        tastePreferences: u.tastePreferences,
        dietaryRestrictions: u.dietaryRestrictions,
      },
      create: {
        email: u.email,
        name: u.name,
        phone: u.phone,
        passwordHash: demoPasswordHash,
        role: u.role,
        nationality: u.nationality,
        preferredTasteProfileId: profileId,
        tastePreferences: u.tastePreferences,
        dietaryRestrictions: u.dietaryRestrictions,
      },
    });
    userMap.set(u.email, record.id);
  }

  // ── Sample Orders (idempotent by orderNumber) ──
  const phoBo = dishMap.get('pho-bo');
  const bunCha = dishMap.get('bun-cha');
  const banhMi = dishMap.get('banh-mi');

  if (phoBo && bunCha && banhMi) {
    const sampleOrders = [
      {
        orderNumber: 'VFT-SEED-001',
        idempotencyKey: 'IDEMP-VFT-SEED-001',
        userId: userMap.get('tourist@example.com') ?? null,
        status: OrderStatus.PENDING,
        fulfillmentType: FulfillmentType.DELIVERY,
        paymentStatus: PaymentStatus.UNPAID,
        paymentMethod: PaymentMethod.CASH_ON_DELIVERY,
        customerName: 'Kim Min-Jun',
        customerEmail: 'tourist@example.com',
        customerPhone: '1012345678',
        customerPhoneHash: hashPhone('+821012345678'),
        customerDialCode: '+82',
        customerCountryCode: 'KR',
        preferredContactChannel: 'WHATSAPP',
        isWhatsAppAvailable: true,
        hotelOrBuildingName: 'Lotte Hotel Hanoi',
        roomOrFloorNumber: '1204',
        deliveryAddress: '54 Liễu Giai, Ba Đình, Hà Nội',
        customerNotes: 'Cho thêm nhiều ớt tươi, gửi lễ tân nếu chưa nghe máy.',
        subtotal: BigInt(130000),
        customizationTotal: BigInt(50000),
        deliveryFee: BigInt(15000),
        discountTotal: BigInt(0),
        total: BigInt(195000),
        currency: 'VND',
        items: [
          {
            dishId: phoBo.id,
            dishNameSnapshot: phoBo.name,
            dishSlugSnapshot: phoBo.slug,
            dishCategorySnapshot: phoBo.category,
            quantity: 2,
            basePriceSnapshot: BigInt(65000),
            customizationPrice: BigInt(25000),
            finalUnitPrice: BigInt(90000),
            lineTotal: BigInt(180000),
            notes: 'Thêm thịt bò tái và ớt tươi kiểu Hàn Quốc',
            tasteCustomizations: [
              {
                attributeCodeSnapshot: 'spice_level',
                attributeNameSnapshot: 'Độ cay (Spiciness)',
                selectedValue: 5,
                customerLabelSnapshot: 'Cay nhiều',
                kitchenInstructionSnapshot: 'Extra hot chili paste',
                priceDeltaSnapshot: BigInt(0),
              },
              {
                attributeCodeSnapshot: 'fish_sauce_intensity',
                attributeNameSnapshot: 'Vị nước mắm (Fish Sauce)',
                selectedValue: 2,
                customerLabelSnapshot: 'Mắm nhẹ',
                kitchenInstructionSnapshot: 'Half fish sauce portion',
                priceDeltaSnapshot: BigInt(0),
              },
            ],
            ingredientCustomizations: [
              {
                ingredientId: ingredientMap.get('BEEF_SLICES') ?? null,
                ingredientNameSnapshot: 'Thịt bò tươi',
                action: 'INCREASED',
                selectedQuantity: 2,
                unit: 'phần',
                priceDeltaSnapshot: BigInt(25000),
                kitchenInstructionSnapshot: 'INCREASED Thịt bò tươi to 2 phần',
              },
              {
                ingredientId: ingredientMap.get('FRESH_CHILI') ?? null,
                ingredientNameSnapshot: 'Ớt tươi thái lát',
                action: 'INCREASED',
                selectedQuantity: 2,
                unit: 'phần',
                priceDeltaSnapshot: BigInt(0),
                kitchenInstructionSnapshot: 'INCREASED Ớt tươi thái lát to 2 phần',
              },
            ],
            substitutions: [],
          },
        ],
        statusHistory: [
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.PENDING,
            actor: 'CUSTOMER',
            reason: 'Khách hàng đặt đơn trực tuyến',
          },
        ],
      },
      {
        orderNumber: 'VFT-SEED-002',
        idempotencyKey: 'IDEMP-VFT-SEED-002',
        userId: userMap.get('user@example.com') ?? null,
        status: OrderStatus.PREPARING,
        fulfillmentType: FulfillmentType.PICKUP,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: PaymentMethod.MOCK_PAYMENT,
        customerName: 'Alex Johnson',
        customerEmail: 'user@example.com',
        customerPhone: '4155552671',
        customerPhoneHash: hashPhone('+14155552671'),
        customerDialCode: '+1',
        customerCountryCode: 'US',
        preferredContactChannel: 'PHONE_CALL',
        isWhatsAppAvailable: false,
        hotelOrBuildingName: null,
        roomOrFloorNumber: null,
        deliveryAddress: null,
        customerNotes: 'No cilantro please, vegetarian tofu substitution.',
        subtotal: BigInt(70000),
        customizationTotal: BigInt(-10000),
        deliveryFee: BigInt(0),
        discountTotal: BigInt(0),
        total: BigInt(60000),
        currency: 'VND',
        items: [
          {
            dishId: banhMi.id,
            dishNameSnapshot: banhMi.name,
            dishSlugSnapshot: banhMi.slug,
            dishCategorySnapshot: banhMi.category,
            quantity: 2,
            basePriceSnapshot: BigInt(35000),
            customizationPrice: BigInt(-5000),
            finalUnitPrice: BigInt(30000),
            lineTotal: BigInt(60000),
            notes: 'Không cay, bỏ ngò rí, thay thịt bằng đậu phụ',
            tasteCustomizations: [
              {
                attributeCodeSnapshot: 'spice_level',
                attributeNameSnapshot: 'Độ cay (Spiciness)',
                selectedValue: 0,
                customerLabelSnapshot: 'Không cay',
                kitchenInstructionSnapshot: 'No chili/spicy sauce',
                priceDeltaSnapshot: BigInt(0),
              },
            ],
            ingredientCustomizations: [
              {
                ingredientId: ingredientMap.get('CILANTRO') ?? null,
                ingredientNameSnapshot: 'Ngò gai & rau mùi',
                action: 'REMOVED',
                selectedQuantity: 0,
                unit: 'phần',
                priceDeltaSnapshot: BigInt(0),
                kitchenInstructionSnapshot: 'REMOVED Ngò gai & rau mùi to 0 phần',
              },
            ],
            substitutions: [
              {
                originalIngredientId: ingredientMap.get('PORK_BELLY') ?? null,
                originalIngredientNameSnapshot: 'Thịt heo quay / ba chỉ',
                substituteIngredientNameSnapshot: 'Đậu phụ chiên',
                priceDeltaSnapshot: BigInt(-5000),
                kitchenInstructionSnapshot: 'Thay thịt bằng đậu sốt nấm',
              },
            ],
          },
        ],
        statusHistory: [
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.PENDING,
            actor: 'CUSTOMER',
            reason: 'Đặt đơn mang về',
          },
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.CONFIRMED,
            actor: 'STAFF',
            reason: 'Bếp đã xác nhận đơn',
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.PREPARING,
            actor: 'STAFF',
            reason: 'Đang nướng bánh và áp chảo đậu phụ',
          },
        ],
      },
      {
        orderNumber: 'VFT-SEED-003',
        idempotencyKey: 'IDEMP-VFT-SEED-003',
        userId: null,
        status: OrderStatus.COMPLETED,
        fulfillmentType: FulfillmentType.DELIVERY,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: PaymentMethod.MOCK_PAYMENT,
        customerName: 'Kenji Sato',
        customerEmail: null,
        customerPhone: '9012345678',
        customerPhoneHash: hashPhone('+819012345678'),
        customerDialCode: '+81',
        customerCountryCode: 'JP',
        preferredContactChannel: 'WHATSAPP',
        isWhatsAppAvailable: true,
        hotelOrBuildingName: 'Daewoo Hotel Hanoi',
        roomOrFloorNumber: '812',
        deliveryAddress: '360 Kim Mã, Ba Đình, Hà Nội',
        customerNotes: 'Vị thanh nhẹ, ít chua ngọt.',
        subtotal: BigInt(120000),
        customizationTotal: BigInt(-30000),
        deliveryFee: BigInt(15000),
        discountTotal: BigInt(0),
        total: BigInt(105000),
        currency: 'VND',
        items: [
          {
            dishId: bunCha.id,
            dishNameSnapshot: bunCha.name,
            dishSlugSnapshot: bunCha.slug,
            dishCategorySnapshot: bunCha.category,
            quantity: 2,
            basePriceSnapshot: BigInt(60000),
            customizationPrice: BigInt(-15000),
            finalUnitPrice: BigInt(45000),
            lineTotal: BigInt(90000),
            notes: 'Nước chấm thanh nhẹ chuẩn vị Nhật, thay chả đậu',
            tasteCustomizations: [
              {
                attributeCodeSnapshot: 'sweetness',
                attributeNameSnapshot: 'Độ ngọt (Sweetness)',
                selectedValue: 1,
                customerLabelSnapshot: 'Ngọt thanh nhẹ',
                kitchenInstructionSnapshot: 'Light sweet dipping',
                priceDeltaSnapshot: BigInt(0),
              },
              {
                attributeCodeSnapshot: 'sourness',
                attributeNameSnapshot: 'Độ chua (Sourness)',
                selectedValue: 1,
                customerLabelSnapshot: 'Chua dịu',
                kitchenInstructionSnapshot: 'Mild sour',
                priceDeltaSnapshot: BigInt(0),
              },
            ],
            ingredientCustomizations: [
              {
                ingredientId: ingredientMap.get('FRESH_CHILI') ?? null,
                ingredientNameSnapshot: 'Ớt tươi thái lát',
                action: 'REMOVED',
                selectedQuantity: 0,
                unit: 'đĩa',
                priceDeltaSnapshot: BigInt(0),
                kitchenInstructionSnapshot: 'REMOVED Ớt tươi thái lát to 0 đĩa',
              },
            ],
            substitutions: [
              {
                originalIngredientId: ingredientMap.get('PORK_GRILLED') ?? null,
                originalIngredientNameSnapshot: 'Thịt nướng chả',
                substituteIngredientNameSnapshot: 'Đậu phụ chiên',
                priceDeltaSnapshot: BigInt(-15000),
                kitchenInstructionSnapshot: 'Thay chả nướng bằng chả đậu chiên sốt thơm',
              },
            ],
          },
        ],
        statusHistory: [
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.PENDING,
            actor: 'CUSTOMER',
            reason: 'Khách hàng hoàn tất gửi đơn online',
          },
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.CONFIRMED,
            actor: 'STAFF',
            reason: 'Bếp đã nhận đơn',
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.PREPARING,
            actor: 'STAFF',
            reason: 'Đang chế biến chả đậu phụ',
          },
          {
            fromStatus: OrderStatus.PREPARING,
            toStatus: OrderStatus.READY,
            actor: 'STAFF',
            reason: 'Đóng gói hoàn tất',
          },
          {
            fromStatus: OrderStatus.READY,
            toStatus: OrderStatus.COMPLETED,
            actor: 'STAFF',
            reason: 'Đã giao hàng thành công',
          },
        ],
      },
      {
        orderNumber: 'VFT-SEED-004',
        idempotencyKey: 'IDEMP-VFT-SEED-004',
        userId: userMap.get('demo@vietnamesefood.com') ?? null,
        status: OrderStatus.READY,
        fulfillmentType: FulfillmentType.PICKUP,
        paymentStatus: PaymentStatus.UNPAID,
        paymentMethod: PaymentMethod.CASH_ON_PICKUP,
        customerName: 'Nguyễn Văn Demo',
        customerEmail: 'demo@vietnamesefood.com',
        customerPhone: '0912345678',
        customerPhoneHash: hashPhone('+84912345678'),
        customerDialCode: '+84',
        customerCountryCode: 'VN',
        preferredContactChannel: 'PHONE_CALL',
        isWhatsAppAvailable: false,
        hotelOrBuildingName: null,
        roomOrFloorNumber: null,
        deliveryAddress: null,
        customerNotes: 'Chuẩn vị truyền thống Hà Nội.',
        subtotal: BigInt(125000),
        customizationTotal: BigInt(0),
        deliveryFee: BigInt(0),
        discountTotal: BigInt(0),
        total: BigInt(125000),
        currency: 'VND',
        items: [
          {
            dishId: phoBo.id,
            dishNameSnapshot: phoBo.name,
            dishSlugSnapshot: phoBo.slug,
            dishCategorySnapshot: phoBo.category,
            quantity: 1,
            basePriceSnapshot: BigInt(65000),
            customizationPrice: BigInt(0),
            finalUnitPrice: BigInt(65000),
            lineTotal: BigInt(65000),
            notes: 'Đầy đủ rau thơm chuẩn vị',
            tasteCustomizations: [
              {
                attributeCodeSnapshot: 'fish_sauce_intensity',
                attributeNameSnapshot: 'Vị nước mắm (Fish Sauce)',
                selectedValue: 3,
                customerLabelSnapshot: 'Chuẩn vị truyền thống',
                kitchenInstructionSnapshot: 'Standard fish sauce',
                priceDeltaSnapshot: BigInt(0),
              },
              {
                attributeCodeSnapshot: 'herb_intensity',
                attributeNameSnapshot: 'Rau thơm (Herbs)',
                selectedValue: 4,
                customerLabelSnapshot: 'Đầy đủ rau thơm',
                kitchenInstructionSnapshot: 'Full herb set',
                priceDeltaSnapshot: BigInt(0),
              },
            ],
            ingredientCustomizations: [],
            substitutions: [],
          },
          {
            dishId: bunCha.id,
            dishNameSnapshot: bunCha.name,
            dishSlugSnapshot: bunCha.slug,
            dishCategorySnapshot: bunCha.category,
            quantity: 1,
            basePriceSnapshot: BigInt(60000),
            customizationPrice: BigInt(0),
            finalUnitPrice: BigInt(60000),
            lineTotal: BigInt(60000),
            notes: 'Nước chấm vừa vặn',
            tasteCustomizations: [
              {
                attributeCodeSnapshot: 'sweetness',
                attributeNameSnapshot: 'Độ ngọt (Sweetness)',
                selectedValue: 3,
                customerLabelSnapshot: 'Vừa vặn truyền thống',
                kitchenInstructionSnapshot: 'Standard sweet dipping',
                priceDeltaSnapshot: BigInt(0),
              },
            ],
            ingredientCustomizations: [],
            substitutions: [],
          },
        ],
        statusHistory: [
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.PENDING,
            actor: 'CUSTOMER',
            reason: 'Đặt đơn nhận tại quầy',
          },
          {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.CONFIRMED,
            actor: 'STAFF',
            reason: 'Bếp đã xác nhận đơn',
          },
          {
            fromStatus: OrderStatus.CONFIRMED,
            toStatus: OrderStatus.PREPARING,
            actor: 'STAFF',
            reason: 'Đang chuẩn bị món',
          },
          {
            fromStatus: OrderStatus.PREPARING,
            toStatus: OrderStatus.READY,
            actor: 'STAFF',
            reason: 'Món đã hoàn tất sẵn sàng tại quầy',
          },
        ],
      },
    ];

    for (const ord of sampleOrders) {
      const existing = await prisma.order.findUnique({
        where: { orderNumber: ord.orderNumber },
      });
      if (existing) {
        await prisma.order.update({
          where: { id: existing.id },
          data: {
            customerPhone: ord.customerPhone,
            customerPhoneHash: ord.customerPhoneHash,
          },
        });
      } else {
        await prisma.order.create({
          data: {
            orderNumber: ord.orderNumber,
            idempotencyKey: ord.idempotencyKey,
            userId: ord.userId,
            status: ord.status,
            fulfillmentType: ord.fulfillmentType,
            paymentStatus: ord.paymentStatus,
            paymentMethod: ord.paymentMethod,
            customerName: ord.customerName,
            customerEmail: ord.customerEmail,
            customerPhone: ord.customerPhone,
            customerPhoneHash: ord.customerPhoneHash,
            customerDialCode: ord.customerDialCode,
            customerCountryCode: ord.customerCountryCode,
            preferredContactChannel: ord.preferredContactChannel,
            isWhatsAppAvailable: ord.isWhatsAppAvailable,
            hotelOrBuildingName: ord.hotelOrBuildingName,
            roomOrFloorNumber: ord.roomOrFloorNumber,
            deliveryAddress: ord.deliveryAddress,
            customerNotes: ord.customerNotes,
            subtotal: ord.subtotal,
            customizationTotal: ord.customizationTotal,
            deliveryFee: ord.deliveryFee,
            discountTotal: ord.discountTotal,
            total: ord.total,
            currency: ord.currency,
            items: {
              create: ord.items.map((item) => ({
                dishId: item.dishId,
                dishNameSnapshot: item.dishNameSnapshot,
                dishSlugSnapshot: item.dishSlugSnapshot,
                dishCategorySnapshot: item.dishCategorySnapshot,
                quantity: item.quantity,
                basePriceSnapshot: item.basePriceSnapshot,
                customizationPrice: item.customizationPrice,
                finalUnitPrice: item.finalUnitPrice,
                lineTotal: item.lineTotal,
                notes: item.notes,
                tasteCustomizations: { create: item.tasteCustomizations },
                ingredientCustomizations: { create: item.ingredientCustomizations },
                substitutions: { create: item.substitutions },
              })),
            },
            statusHistory: {
              create: ord.statusHistory,
            },
          },
        });
      }
    }
  }

  console.log('Seeding finished successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });