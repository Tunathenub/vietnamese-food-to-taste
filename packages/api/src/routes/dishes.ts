import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { prisma } from '../lib/prisma.js';
import type { ApiResponse } from '@vft/shared';

export const dishRoutes: Router = Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DISH_IMAGES_DIR = path.resolve(__dirname, '../../../web/public/images/dishes');
const DISH_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'] as const;

export function resolveDishImagePath(slug: string, fallbackUrl: string): string {
  const candidates = Array.from(new Set([slug, slug.replace(/-/g, '_')]));
  for (const baseName of candidates) {
    for (const ext of DISH_IMAGE_EXTENSIONS) {
      const filePath = path.join(DISH_IMAGES_DIR, `${baseName}.${ext}`);
      if (fs.existsSync(filePath)) {
        return `/images/dishes/${baseName}.${ext}`;
      }
    }
  }
  return fallbackUrl;
}

// ── Types for Fallback Dish Definitions ──

interface FallbackTasteOption {
  value: number;
  customerLabel: string;
  customerDescription?: string;
  priceDelta: number;
}

interface FallbackTasteConfig {
  attributeId: string;
  code: string;
  name: string;
  baseValue: number;
  minValue: number;
  maxValue: number;
  isAdjustable: boolean;
  options: FallbackTasteOption[];
}

interface FallbackIngredient {
  dishIngredientId: string;
  ingredientId: string;
  name: string;
  role: string;
  defaultQuantity: number;
  minQuantity: number;
  maxQuantity: number;
  unit: string;
  priceDeltaPerStep: number;
  isQuantityAdjustable: boolean;
  isAvailable: boolean;
}

interface FallbackSubstitution {
  id: string;
  originalIngredientId: string;
  originalIngredientName: string;
  substituteIngredientId: string;
  substituteIngredientName: string;
  reason: string;
  priceDelta: number;
  isAvailable: boolean;
}

interface FallbackDish {
  id: string;
  slug: string;
  name: string;
  description: string;
  shortDescription?: string;
  imagePath: string;
  imageUrl?: string;
  category: string;
  basePrice: number;
  currency: string;
  prepTimeMinutes: number;
  preparationTimeMinutes?: number;
  isAvailable: boolean;
  allergens: string[];
  dietaryTags: string[];
  isVegetarianFriendly?: boolean;
  tasteConfigurations: FallbackTasteConfig[];
  ingredients: FallbackIngredient[];
  substitutions: FallbackSubstitution[];
}

// ── Fallback Seed Data (All 8 Initial MVP Dishes) ──

export const FALLBACK_DISHES: FallbackDish[] = [
  {
    id: 'pho-bo-id',
    slug: 'pho-bo',
    name: 'Phở Bò Hà Nội',
    shortDescription: 'Bánh phở mềm cùng nước dùng hầm xương bò 12 tiếng thơm thảo mộc quế hồi.',
    description: 'Món ăn quốc hồn quốc túy của Việt Nam. Nước dùng được ninh kỹ từ xương ống bò tươi cùng gừng nướng, thảo quả, hoa hồi và quế chi. Thịt bò tái mềm ngọt tự nhiên, bánh phở tươi tráng mềm mướt.',
    imagePath: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600',
    category: 'NOODLE_SOUP',
    basePrice: 65000,
    currency: 'VND',
    prepTimeMinutes: 15,
    preparationTimeMinutes: 15,
    isAvailable: true,
    allergens: ['FISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không dùng ớt tươi hoặc sa tế', priceDelta: 0 },
          { value: 1, customerLabel: 'Hơi cay', customerDescription: 'Vài lát ớt tươi mỏng', priceDelta: 0 },
          { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Ớt tươi và một chút tương ớt', priceDelta: 0 },
          { value: 5, customerLabel: 'Cay nhiều', customerDescription: 'Cay nồng với sa tế ớt hiểm', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-fish-sauce',
        code: 'fish_sauce_intensity',
        name: 'Vị nước mắm (Fish Sauce)',
        baseValue: 1,
        minValue: 0,
        maxValue: 2,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không mắm', customerDescription: 'Dùng muối biển thanh dịu', priceDelta: 0 },
          { value: 1, customerLabel: 'Mắm nhẹ', customerDescription: 'Nêm mắm vừa phải', priceDelta: 0 },
          { value: 2, customerLabel: 'Thêm nước mắm', customerDescription: 'Phục vụ chén mắm cốt riêng', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau thơm (Herbs)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không rau thơm', customerDescription: 'Không hành hoa, ngò gai', priceDelta: 0 },
          { value: 2, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ rắc chút hành hoa', priceDelta: 0 },
          { value: 3, customerLabel: 'Vừa đủ rau thơm', customerDescription: 'Hành hoa, rau mùi, húng quế cân bằng', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Thêm đĩa rau thơm và húng quế tươi', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sour',
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 3,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không chanh', customerDescription: 'Giữ nguyên vị ngọt thanh của nước dùng', priceDelta: 0 },
          { value: 1, customerLabel: 'Chua nhẹ', customerDescription: '1 lát chanh tươi', priceDelta: 0 },
          { value: 3, customerLabel: 'Chua thanh', customerDescription: 'Thêm 2 lát chanh tươi', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-pho-beef',
        ingredientId: 'ing-beef',
        name: 'Thịt bò tươi',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 25000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-pho-chili',
        ingredientId: 'ing-chili',
        name: 'Ớt tươi thái lát',
        role: 'OPTIONAL',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-pho-basil',
        ingredientId: 'ing-basil',
        name: 'Húng quế',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'đĩa',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-pho-sprouts',
        ingredientId: 'ing-bean-sprouts',
        name: 'Giá đỗ',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-pho-tofu',
        originalIngredientId: 'ing-beef',
        originalIngredientName: 'Thịt bò tươi',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Đậu phụ chiên',
        reason: 'Tùy chọn ăn chay',
        priceDelta: -10000,
        isAvailable: true,
      },
      {
        id: 'sub-pho-mushroom',
        originalIngredientId: 'ing-beef',
        originalIngredientName: 'Thịt bò tươi',
        substituteIngredientId: 'ing-mushrooms',
        substituteIngredientName: 'Nấm đùi gà & nấm hương',
        reason: 'Tùy chọn thanh đạm với nấm',
        priceDelta: -5000,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'bun-bo-hue-id',
    slug: 'bun-bo-hue',
    name: 'Bún Bò Huế Cố Đô',
    shortDescription: 'Sợi bún to đậm đà trong nước dùng cay nồng hương sả, mắm ruốc và thịt bò bắp hoa.',
    description: 'Đặc sản cố đô Huế với nước dùng ninh từ xương bò và giò heo, thơm nồng mùi sả cây, mắm ruốc Huế và sa tế ớt chưng. Ăn kèm bắp bò thái mỏng, chả Huế và rau sống thái rối.',
    imagePath: 'https://images.unsplash.com/photo-1576577445504-6af96477db52?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1576577445504-6af96477db52?w=600',
    category: 'NOODLE_SOUP',
    basePrice: 70000,
    currency: 'VND',
    prepTimeMinutes: 18,
    preparationTimeMinutes: 18,
    isAvailable: true,
    allergens: ['SHELLFISH', 'FISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 4,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Cay nhẹ (Ít sa tế)', customerDescription: 'Giảm tối đa ớt chưng, giữ vị sả thanh', priceDelta: 0 },
          { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Sa tế ớt vừa phải dễ ăn', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay chuẩn Huế', customerDescription: 'Đậm đà sa tế sả ớt truyền thống', priceDelta: 0 },
          { value: 5, customerLabel: 'Siêu cay', customerDescription: 'Thêm nhiều sa tế và ớt hiểm tươi', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau thơm (Herbs)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không rau sống', customerDescription: 'Không hành ngò và rau ghém', priceDelta: 0 },
          { value: 3, customerLabel: 'Đầy đủ rau ghém', customerDescription: 'Hoa chuối, rau muống chẻ, rau thơm', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Thêm đĩa rau ghém tươi lớn', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-fish-sauce',
        code: 'fish_sauce_intensity',
        name: 'Độ đậm mắm (Seasoning)',
        baseValue: 3,
        minValue: 1,
        maxValue: 4,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Vị thanh nhẹ', customerDescription: 'Giảm mắm ruốc cho thực khách mới', priceDelta: 0 },
          { value: 3, customerLabel: 'Chuẩn vị cố đô', customerDescription: 'Hài hòa hương mắm ruốc Huế', priceDelta: 0 },
          { value: 4, customerLabel: 'Đậm đà', customerDescription: 'Thêm chút nước mắm ớt riêng', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sour',
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 3,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không chanh', customerDescription: 'Không vắt chanh', priceDelta: 0 },
          { value: 1, customerLabel: 'Chua nhẹ', customerDescription: '1 lát chanh tươi', priceDelta: 0 },
          { value: 3, customerLabel: 'Chua đậm', customerDescription: '2 lát chanh tươi', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-bbh-beef',
        ingredientId: 'ing-beef',
        name: 'Thịt bò bắp tươi',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 25000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bbh-sausage',
        ingredientId: 'ing-pork-sausage',
        name: 'Chả Huế',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 15000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bbh-chili-oil',
        ingredientId: 'ing-chili-oil',
        name: 'Sa tế ớt chưng dầu sả',
        role: 'OPTIONAL',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-bbh-tofu',
        originalIngredientId: 'ing-beef',
        originalIngredientName: 'Thịt bò bắp tươi',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Đậu phụ chiên',
        reason: 'Tùy chọn thay thế bằng đậu phụ',
        priceDelta: -10000,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'bun-cha-id',
    slug: 'bun-cha',
    name: 'Bún Chả Hà Nội',
    shortDescription: 'Thịt heo nướng than hoa thơm lừng ăn kèm bún tươi và nước chấm chua ngọt.',
    description: 'Chả miếng và chả viên nướng xém cạnh than hoa vàng ruộm thơm nức mũi, thả vào bát nước chấm chua ngọt có nộm đu đủ xanh cà rốt giòn rụm.',
    imagePath: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1594041680534-e8c8cdebd659?w=600',
    category: 'NOODLE',
    basePrice: 60000,
    currency: 'VND',
    prepTimeMinutes: 12,
    preparationTimeMinutes: 12,
    isAvailable: true,
    allergens: ['FISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-sweet',
        code: 'sweetness',
        name: 'Độ ngọt nước chấm (Sweetness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Ngọt thanh nhẹ', customerDescription: 'Giảm 50% đường trong nước chấm', priceDelta: 0 },
          { value: 3, customerLabel: 'Chuẩn vị Hà Nội', customerDescription: 'Chua ngọt hài hòa truyền thống', priceDelta: 0 },
          { value: 5, customerLabel: 'Ngọt đậm', customerDescription: 'Thiên ngọt kiểu miền Nam', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sour',
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Chua dịu', customerDescription: 'Ít giấm tỏi', priceDelta: 0 },
          { value: 3, customerLabel: 'Chua thanh vừa miệng', customerDescription: 'Cân bằng giấm tỏi và đu đủ ngâm', priceDelta: 0 },
          { value: 5, customerLabel: 'Chua đậm', customerDescription: 'Thêm giấm tỏi và nộm đu đủ chua dịu', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-fish-sauce',
        code: 'fish_sauce_intensity',
        name: 'Vị nước mắm (Fish Sauce)',
        baseValue: 4,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Mắm nhẹ', customerDescription: 'Pha loãng thanh dịu', priceDelta: 0 },
          { value: 4, customerLabel: 'Chuẩn vị truyền thống', customerDescription: 'Đậm vị nước mắm ấm nóng', priceDelta: 0 },
          { value: 5, customerLabel: 'Đậm đà', customerDescription: 'Nước mắm cốt đậm vị', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không dùng ớt trong nước chấm', priceDelta: 0 },
          { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Ít ớt tươi thái lát', priceDelta: 0 },
          { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Ớt tươi băm trong nước chấm', priceDelta: 0 },
          { value: 5, customerLabel: 'Cay nhiều', customerDescription: 'Thêm nhiều ớt hiểm', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau thơm (Herbs)',
        baseValue: 4,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không rau sống', customerDescription: 'Không rau kinh giới, tía tô', priceDelta: 0 },
          { value: 2, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ xà lách giòn', priceDelta: 0 },
          { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Kinh giới, tía tô, xà lách chuẩn Hà Nội', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Thêm đĩa rau sống lớn', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-bc-pork',
        ingredientId: 'ing-pork',
        name: 'Thịt nướng chả',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'suất',
        priceDeltaPerStep: 25000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bc-chili',
        ingredientId: 'ing-chili',
        name: 'Ớt tươi thái lát',
        role: 'OPTIONAL',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 3,
        unit: 'đĩa',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bc-herbs',
        ingredientId: 'ing-fresh-herbs',
        name: 'Rau sống & rau thơm tổng hợp',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 3,
        unit: 'đĩa',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-bc-tofu',
        originalIngredientId: 'ing-pork',
        originalIngredientName: 'Thịt nướng chả',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Chả đậu hũ nướng nấm',
        reason: 'Tùy chọn chay',
        priceDelta: -15000,
        isAvailable: true,
      },
      {
        id: 'sub-bc-soy',
        originalIngredientId: 'ing-dipping-sauce',
        originalIngredientName: 'Nước chấm chua ngọt pha sẵn',
        substituteIngredientId: 'ing-soy-sauce',
        substituteIngredientName: 'Nước tương chay thảo mộc',
        reason: 'Thuần chay không nước mắm',
        priceDelta: 0,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'banh-mi-id',
    slug: 'banh-mi',
    name: 'Bánh Mì Kẹp Đặc Biệt',
    shortDescription: 'Vỏ bánh giòn rụm kẹp pate béo ngậy, thịt xá xíu, đồ chua và rau thơm.',
    description: 'Món ăn đường phố biểu tượng của Việt Nam với lớp pate gan thủ công, thịt ba chỉ, dưa chuột và sốt ớt tươi giòn tan.',
    imagePath: 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1626804475297-41608ea09aeb?w=600',
    category: 'SANDWICH',
    basePrice: 35000,
    currency: 'VND',
    prepTimeMinutes: 5,
    preparationTimeMinutes: 5,
    isAvailable: true,
    allergens: ['GLUTEN', 'EGG', 'DAIRY'],
    dietaryTags: [],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 2,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không ớt, không sốt cay', priceDelta: 0 },
          { value: 2, customerLabel: 'Cay nhẹ', customerDescription: 'Một đường tương ớt', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Ớt tươi thái lát + tương ớt cay', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau mùi (Coriander)',
        baseValue: 3,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không rau mùi', customerDescription: 'Bỏ hoàn toàn rau mùi & hành lá', priceDelta: 0 },
          { value: 3, customerLabel: 'Vừa đủ rau mùi', customerDescription: 'Rau mùi tươi và dưa chuột giòn', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều rau mùi', customerDescription: 'Thêm nhiều rau mùi thơm', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sweet',
        code: 'sweetness',
        name: 'Độ ngọt đồ chua (Sweetness)',
        baseValue: 2,
        minValue: 0,
        maxValue: 4,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không đồ chua ngọt', customerDescription: 'Giảm đồ chua', priceDelta: 0 },
          { value: 2, customerLabel: 'Cân bằng vừa vặn', customerDescription: 'Đồ chua cà rốt củ cải chuẩn vị', priceDelta: 0 },
          { value: 4, customerLabel: 'Thêm đồ chua ngọt', customerDescription: 'Nhiều đồ chua giòn ngọt', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-oil',
        code: 'oil_richness',
        name: 'Độ béo (Pâté & Mayo)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Ít béo thanh nhẹ', customerDescription: 'Ít sốt bơ trứng và pate', priceDelta: 0 },
          { value: 3, customerLabel: 'Béo vừa chuẩn vị', customerDescription: 'Pate gan và sốt bơ vừa phải', priceDelta: 0 },
          { value: 5, customerLabel: 'Béo ngậy đặc biệt', customerDescription: 'Thêm nhiều pate và mayonnaise', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-bm-pork',
        ingredientId: 'ing-pork-belly',
        name: 'Thịt heo quay / ba chỉ',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 15000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bm-cilantro',
        ingredientId: 'ing-cilantro',
        name: 'Ngò gai & rau mùi',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bm-mayo',
        ingredientId: 'ing-mayonnaise',
        name: 'Sốt Mayonnaise béo ngậy',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-bm-tofu',
        originalIngredientId: 'ing-pork-belly',
        originalIngredientName: 'Thịt heo quay / ba chỉ',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Đậu sốt nấm',
        reason: 'Chay thanh đạm',
        priceDelta: -5000,
        isAvailable: true,
      },
      {
        id: 'sub-bm-chicken',
        originalIngredientId: 'ing-pork-belly',
        originalIngredientName: 'Thịt heo quay / ba chỉ',
        substituteIngredientId: 'ing-chicken',
        substituteIngredientName: 'Thịt gà nướng xé',
        reason: 'Không ăn thịt heo',
        priceDelta: 0,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'com-tam-id',
    slug: 'com-tam',
    name: 'Cơm Tấm Sườn Bì Chả',
    shortDescription: 'Hạt gạo tấm dẻo thơm ăn cùng sườn cốt lết nướng mật ong, bì sợi và chả trứng hấp.',
    description: 'Món cơm trứ danh Sài Gòn với miếng sườn cốt lết ướp mật ong sả tỏi nướng than thơm lừng, mỡ hành xanh mướt, đồ chua và nước mắm kẹo chua ngọt.',
    imagePath: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600',
    category: 'RICE',
    basePrice: 70000,
    currency: 'VND',
    prepTimeMinutes: 20,
    preparationTimeMinutes: 20,
    isAvailable: true,
    allergens: ['FISH', 'EGG'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-sweet',
        code: 'sweetness',
        name: 'Độ ngọt nước mắm (Sweetness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Ngọt nhẹ', customerDescription: 'Nước mắm ít đường thanh vị', priceDelta: 0 },
          { value: 3, customerLabel: 'Ngọt dịu Sài Gòn', customerDescription: 'Nước mắm kẹo chua ngọt chuẩn vị', priceDelta: 0 },
          { value: 5, customerLabel: 'Ngọt đậm', customerDescription: 'Thiên ngọt đậm kiểu miền Nam', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sour',
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 2,
        minValue: 0,
        maxValue: 4,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không chua', customerDescription: 'Không đồ chua và chanh', priceDelta: 0 },
          { value: 2, customerLabel: 'Chua dịu', customerDescription: 'Hài hòa cùng đồ chua', priceDelta: 0 },
          { value: 4, customerLabel: 'Chua thanh', customerDescription: 'Thêm chanh và đồ chua giòn', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-fish-sauce',
        code: 'fish_sauce_intensity',
        name: 'Vị nước mắm (Fish Sauce)',
        baseValue: 4,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Mắm nhẹ', customerDescription: 'Pha loãng thanh dịu', priceDelta: 0 },
          { value: 4, customerLabel: 'Chuẩn vị cơm tấm', customerDescription: 'Nước mắm sánh kẹo đậm đà', priceDelta: 0 },
          { value: 5, customerLabel: 'Đậm đà', customerDescription: 'Thêm chén nước mắm ớt riêng', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Nước mắm tỏi không ớt', priceDelta: 0 },
          { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Vài lát ớt tươi', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay đậm', customerDescription: 'Nhiều ớt băm trong nước mắm', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-oil',
        code: 'oil_richness',
        name: 'Mỡ hành (Scallion Oil)',
        baseValue: 4,
        minValue: 2,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 2, customerLabel: 'Ít mỡ hành', customerDescription: 'Rưới nhẹ mỡ hành thanh vị', priceDelta: 0 },
          { value: 4, customerLabel: 'Chuẩn vị béo thơm', customerDescription: 'Đủ mỡ hành trên sườn và cơm', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều mỡ hành', customerDescription: 'Thêm chén mỡ hành thơm béo', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-ct-pork-chop',
        ingredientId: 'ing-pork-chop',
        name: 'Sườn cốt lết nướng mật ong',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'miếng',
        priceDeltaPerStep: 30000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-ct-scallion-oil',
        ingredientId: 'ing-scallion-oil',
        name: 'Mỡ hành thơm',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-ct-egg',
        ingredientId: 'ing-fried-egg',
        name: 'Trứng ốp la / chả trứng',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 1,
        unit: 'quả',
        priceDeltaPerStep: 10000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-ct-chicken',
        originalIngredientId: 'ing-pork-chop',
        originalIngredientName: 'Sườn cốt lết nướng mật ong',
        substituteIngredientId: 'ing-chicken',
        substituteIngredientName: 'Đùi gà nướng mật ong',
        reason: 'Không ăn thịt heo',
        priceDelta: 0,
        isAvailable: true,
      },
      {
        id: 'sub-ct-tofu',
        originalIngredientId: 'ing-pork-chop',
        originalIngredientName: 'Sườn cốt lết nướng mật ong',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Đậu phụ nướng sả',
        reason: 'Tùy chọn ăn chay',
        priceDelta: -15000,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'goi-cuon-id',
    slug: 'goi-cuon',
    name: 'Gỏi Cuốn Tôm Thịt',
    shortDescription: 'Bánh tráng dẻo cuốn tôm tươi, thịt ba chỉ, bún và rau thơm, chấm sốt tương đậu phộng.',
    description: 'Khai vị thanh mát chuẩn Việt với bánh tráng mỏng dẻo cuốn tôm sú đỏ au, thịt ba chỉ luộc mềm, bún tươi, hẹ và rau thơm, dùng kèm sốt tương đậu phộng béo bùi.',
    imagePath: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1553621042-f6e147245754?w=600',
    category: 'APPETIZER',
    basePrice: 50000,
    currency: 'VND',
    prepTimeMinutes: 12,
    preparationTimeMinutes: 12,
    isAvailable: true,
    allergens: ['PEANUT', 'SHELLFISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau thơm (Herbs)',
        baseValue: 4,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ dùng xà lách và dưa chuột', priceDelta: 0 },
          { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Bạc hà, rau mùi, hẹ tươi', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều rau thơm', customerDescription: 'Tăng cường rau thơm thanh mát', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sweet',
        code: 'sweetness',
        name: 'Độ ngọt nước chấm (Sweetness)',
        baseValue: 2,
        minValue: 0,
        maxValue: 4,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Ít ngọt', customerDescription: 'Giảm đường trong sốt chấm', priceDelta: 0 },
          { value: 2, customerLabel: 'Ngọt thanh vừa vặn', customerDescription: 'Cân bằng bùi ngọt', priceDelta: 0 },
          { value: 4, customerLabel: 'Ngọt đậm', customerDescription: 'Tương chấm đậm ngọt', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không tương ớt', priceDelta: 0 },
          { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Chút tương ớt dịu', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Thêm ớt xay và tương ớt', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-oil',
        code: 'oil_richness',
        name: 'Sốt đậu phộng (Peanut Sauce)',
        baseValue: 1,
        minValue: 0,
        maxValue: 2,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không sốt đậu phộng', customerDescription: 'Đổi sang nước chấm chua ngọt hoặc nước tương', priceDelta: 0 },
          { value: 1, customerLabel: 'Sốt đậu phộng vừa', customerDescription: '1 chén sốt tương đậu phộng tiêu chuẩn', priceDelta: 0 },
          { value: 2, customerLabel: 'Thêm sốt đậu phộng', customerDescription: '2 chén sốt béo bùi', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-gc-shrimp',
        ingredientId: 'ing-shrimp',
        name: 'Tôm tươi hấp',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 20000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-gc-peanut',
        ingredientId: 'ing-peanut-sauce',
        name: 'Sốt tương đậu phộng béo bùi',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'chén',
        priceDeltaPerStep: 5000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-gc-mint',
        ingredientId: 'ing-mint',
        name: 'Rau bạc hà / húng lũi',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-gc-tofu',
        originalIngredientId: 'ing-shrimp',
        originalIngredientName: 'Tôm tươi hấp',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Đậu phụ chiên giòn',
        reason: 'Ăn chay hoặc dị ứng hải sản',
        priceDelta: -10000,
        isAvailable: true,
      },
      {
        id: 'sub-gc-chicken',
        originalIngredientId: 'ing-shrimp',
        originalIngredientName: 'Tôm tươi hấp',
        substituteIngredientId: 'ing-chicken',
        substituteIngredientName: 'Thịt gà xé thanh ngọt',
        reason: 'Dị ứng tôm / hải sản có vỏ',
        priceDelta: 0,
        isAvailable: true,
      },
      {
        id: 'sub-gc-soy',
        originalIngredientId: 'ing-peanut-sauce',
        originalIngredientName: 'Sốt tương đậu phộng béo bùi',
        substituteIngredientId: 'ing-soy-sauce',
        substituteIngredientName: 'Nước tương chay thảo mộc',
        reason: 'Tránh dị ứng đậu phộng',
        priceDelta: 0,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'banh-xeo-id',
    slug: 'banh-xeo',
    name: 'Bánh Xèo Giòn Rụm',
    shortDescription: 'Vỏ bánh bột gạo nghệ vàng ươm giòn tan nhân tôm thịt giá đỗ, cuốn rau sống chấm mắm chua ngọt.',
    description: 'Bánh xèo miền Trung - Nam đổ chảo gang nóng giòn rụm với bột gạo pha nước cốt dừa và tinh bột nghệ, nhân tôm tươi, thịt ba chỉ và giá đỗ ngọt thanh.',
    imagePath: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600',
    category: 'APPETIZER',
    basePrice: 65000,
    currency: 'VND',
    prepTimeMinutes: 22,
    preparationTimeMinutes: 22,
    isAvailable: true,
    allergens: ['SHELLFISH', 'FISH'],
    dietaryTags: ['GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-oil',
        code: 'oil_richness',
        name: 'Độ giòn & dầu (Oil Richness)',
        baseValue: 4,
        minValue: 3,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 3, customerLabel: 'Giòn ráo dầu', customerDescription: 'Chiên ít dầu tối đa, thấm giấy kỹ', priceDelta: 0 },
          { value: 4, customerLabel: 'Giòn rụm chuẩn vị', customerDescription: 'Vỏ bánh vàng giòn truyền thống', priceDelta: 0 },
          { value: 5, customerLabel: 'Giòn béo đậm đà', customerDescription: 'Chiên giòn rụm đậm vị cốt dừa', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau cuốn (Herbs)',
        baseValue: 4,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Ít rau cuốn', customerDescription: 'Chỉ kèm cải xanh và xà lách', priceDelta: 0 },
          { value: 4, customerLabel: 'Đầy đủ rau cuốn', customerDescription: 'Cải bẹ xanh, xà lách, diếp cá, rau thơm', priceDelta: 0 },
          { value: 5, customerLabel: 'Nhiều rau cuốn', customerDescription: 'Thêm mẹt rau cuốn tươi lớn', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sweet',
        code: 'sweetness',
        name: 'Độ ngọt nước chấm (Sweetness)',
        baseValue: 2,
        minValue: 0,
        maxValue: 4,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Ít ngọt', customerDescription: 'Nước chấm giảm đường', priceDelta: 0 },
          { value: 2, customerLabel: 'Vừa miệng', customerDescription: 'Nước mắm chua ngọt hài hòa', priceDelta: 0 },
          { value: 4, customerLabel: 'Ngọt đậm', customerDescription: 'Nước chấm thiên ngọt miền Nam', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sour',
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 3,
        minValue: 1,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Chua nhẹ', customerDescription: 'Ít chanh giấm', priceDelta: 0 },
          { value: 3, customerLabel: 'Chua thanh vừa vặn', customerDescription: 'Cân bằng chua ngọt giải ngấy', priceDelta: 0 },
          { value: 5, customerLabel: 'Chua đậm', customerDescription: 'Thêm đồ chua và chanh tươi', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Không ớt', priceDelta: 0 },
          { value: 1, customerLabel: 'Cay nhẹ', customerDescription: 'Ít ớt tươi thái lát', priceDelta: 0 },
          { value: 4, customerLabel: 'Cay nhiều', customerDescription: 'Thêm ớt băm vào nước chấm', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-bx-shrimp',
        ingredientId: 'ing-shrimp',
        name: 'Tôm tươi hấp',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 20000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bx-sprouts',
        ingredientId: 'ing-bean-sprouts',
        name: 'Giá đỗ',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 2,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-bx-herbs',
        ingredientId: 'ing-fresh-herbs',
        name: 'Rau sống & rau thơm tổng hợp',
        role: 'REMOVABLE',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 3,
        unit: 'đĩa',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-bx-tofu',
        originalIngredientId: 'ing-shrimp',
        originalIngredientName: 'Tôm tươi hấp',
        substituteIngredientId: 'ing-tofu',
        substituteIngredientName: 'Nấm & đậu phụ chay',
        reason: 'Tùy chọn ăn chay & không hải sản',
        priceDelta: -10000,
        isAvailable: true,
      },
      {
        id: 'sub-bx-soy',
        originalIngredientId: 'ing-dipping-sauce',
        originalIngredientName: 'Nước chấm chua ngọt pha sẵn',
        substituteIngredientId: 'ing-soy-sauce',
        substituteIngredientName: 'Nước tương chay thảo mộc',
        reason: 'Thuần chay không nước mắm',
        priceDelta: 0,
        isAvailable: true,
      },
    ],
  },
  {
    id: 'pho-chay-id',
    slug: 'pho-chay',
    name: 'Phở Chay Thanh Đạm',
    shortDescription: 'Nước dùng rau củ quả hầm ngọt tự nhiên cùng nấm hương, đậu phụ chiên vàng và thảo mộc.',
    description: 'Nước dùng thuần chay hầm từ củ cải trắng, mía lau, táo đỏ, nấm hương khô và hồi quế thơm thanh khiết. Phục vụ cùng bánh phở mềm, đậu phụ chiên giòn và các loại nấm tươi.',
    imagePath: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600',
    imageUrl: 'https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600',
    category: 'NOODLE_SOUP',
    basePrice: 60000,
    currency: 'VND',
    prepTimeMinutes: 15,
    preparationTimeMinutes: 15,
    isAvailable: true,
    allergens: ['SOY'],
    dietaryTags: ['VEGETARIAN', 'VEGAN_OPTION', 'GLUTEN_FREE_OPTION', 'DAIRY_FREE'],
    isVegetarianFriendly: true,
    tasteConfigurations: [
      {
        attributeId: 'attr-spice',
        code: 'spice_level',
        name: 'Độ cay (Spiciness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không cay', customerDescription: 'Thanh tịnh không ớt', priceDelta: 0 },
          { value: 1, customerLabel: 'Hơi cay', customerDescription: 'Vài lát ớt tươi', priceDelta: 0 },
          { value: 3, customerLabel: 'Cay vừa', customerDescription: 'Thêm sa tế ớt chay', priceDelta: 0 },
          { value: 5, customerLabel: 'Cay nhiều', customerDescription: 'Cay nồng ớt hiểm và sa tế chay', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-herb',
        code: 'herb_intensity',
        name: 'Rau thơm (Herbs)',
        baseValue: 4,
        minValue: 0,
        maxValue: 5,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không rau thơm', customerDescription: 'Không hành ngò (phù hợp chay trường)', priceDelta: 0 },
          { value: 2, customerLabel: 'Ít rau thơm', customerDescription: 'Chỉ rau mùi nhẹ', priceDelta: 0 },
          { value: 4, customerLabel: 'Đầy đủ rau thơm', customerDescription: 'Ngò gai, húng quế, hành hoa tươi', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sour',
        code: 'sourness',
        name: 'Độ chua (Sourness)',
        baseValue: 1,
        minValue: 0,
        maxValue: 3,
        isAdjustable: true,
        options: [
          { value: 0, customerLabel: 'Không chanh', customerDescription: 'Giữ trọn vị ngọt củ quả', priceDelta: 0 },
          { value: 1, customerLabel: 'Chua nhẹ', customerDescription: '1 lát chanh tươi', priceDelta: 0 },
          { value: 3, customerLabel: 'Chua thanh', customerDescription: '2 lát chanh tươi', priceDelta: 0 },
        ],
      },
      {
        attributeId: 'attr-sweet',
        code: 'sweetness',
        name: 'Độ ngọt nước dùng (Sweetness)',
        baseValue: 2,
        minValue: 1,
        maxValue: 3,
        isAdjustable: true,
        options: [
          { value: 1, customerLabel: 'Thanh đạm ít ngọt', customerDescription: 'Giảm ngọt tự nhiên', priceDelta: 0 },
          { value: 2, customerLabel: 'Ngọt thanh rau củ', customerDescription: 'Chuẩn vị nước dùng nấm & củ cải', priceDelta: 0 },
          { value: 3, customerLabel: 'Ngọt dịu hơn', customerDescription: 'Thêm chút nước dùng táo đỏ mía lau', priceDelta: 0 },
        ],
      },
    ],
    ingredients: [
      {
        dishIngredientId: 'di-pc-tofu',
        ingredientId: 'ing-tofu',
        name: 'Đậu phụ chiên',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 15000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-pc-mushrooms',
        ingredientId: 'ing-mushrooms',
        name: 'Nấm đùi gà & nấm hương',
        role: 'REQUIRED',
        defaultQuantity: 1,
        minQuantity: 1,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 15000,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
      {
        dishIngredientId: 'di-pc-chili',
        ingredientId: 'ing-chili',
        name: 'Ớt tươi thái lát',
        role: 'OPTIONAL',
        defaultQuantity: 1,
        minQuantity: 0,
        maxQuantity: 3,
        unit: 'phần',
        priceDeltaPerStep: 0,
        isQuantityAdjustable: true,
        isAvailable: true,
      },
    ],
    substitutions: [
      {
        id: 'sub-pc-mushroom',
        originalIngredientId: 'ing-tofu',
        originalIngredientName: 'Đậu phụ chiên',
        substituteIngredientId: 'ing-mushrooms',
        substituteIngredientName: 'Thêm nấm đùi gà (Không đậu nành)',
        reason: 'Tránh dị ứng đậu nành (Soy-free)',
        priceDelta: 0,
        isAvailable: true,
      },
    ],
  },
];

// ── Database Reachability & Resilience Helpers ──

let dbHealthyCache: { isHealthy: boolean; timestamp: number } | null = null;
const CACHE_TTL_MS = 5000;

export function checkDatabaseReachability(): Promise<boolean> {
  const now = Date.now();
  if (dbHealthyCache && now - dbHealthyCache.timestamp < CACHE_TTL_MS) {
    return Promise.resolve(dbHealthyCache.isHealthy);
  }

  return new Promise((resolve) => {
    let host = '127.0.0.1';
    let port = 5432;
    try {
      if (process.env.DATABASE_URL) {
        const parsed = new URL(process.env.DATABASE_URL);
        host = parsed.hostname === 'localhost' ? '127.0.0.1' : (parsed.hostname || '127.0.0.1');
        port = parsed.port ? parseInt(parsed.port, 10) : 5432;
      }
    } catch {
      // Ignore malformed DATABASE_URL and fall back to default host/port
    }

    const socket = net.createConnection({ host, port, timeout: 80 });
    let resolved = false;

    const done = (isHealthy: boolean) => {
      if (!resolved) {
        resolved = true;
        socket.destroy();
        dbHealthyCache = { isHealthy, timestamp: Date.now() };
        resolve(isHealthy);
      }
    };

    socket.once('connect', () => done(true));
    socket.once('error', () => done(false));
    socket.once('timeout', () => done(false));
  });
}

export function withTimeout<T>(promise: Promise<T>, timeoutMs = 800): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`Database query timed out after ${timeoutMs}ms`)), timeoutMs)
    ),
  ]);
}

export async function queryWithFallback<T>(
  dbQueryFn: () => Promise<T>,
  fallbackFn: () => T | Promise<T>
): Promise<T> {
  const isHealthy = await checkDatabaseReachability();
  if (!isHealthy) {
    return fallbackFn();
  }

  try {
    return await withTimeout(dbQueryFn(), 800);
  } catch (err) {
    dbHealthyCache = { isHealthy: false, timestamp: Date.now() };
    return fallbackFn();
  }
}

const DISH_SLUG_ALIASES: Record<string, string> = {
  'pho-bo': 'pho-bo',
  'bun-bo-hue': 'bun-bo-hue',
  'bun-cha': 'bun-cha',
  'banh-mi': 'banh-mi',
  'banh-mi-thit': 'banh-mi',
  'com-tam': 'com-tam',
  'com-tam-suon': 'com-tam',
  'goi-cuon': 'goi-cuon',
  'banh-xeo': 'banh-xeo',
  'pho-chay': 'pho-chay',
};

export function normalizeDishSlug(dishIdOrSlug: string): string {
  let lower = dishIdOrSlug.trim().toLowerCase();
  if (lower.endsWith('-veg-id')) lower = lower.slice(0, -'-veg-id'.length);
  else if (lower.endsWith('-uuid')) lower = lower.slice(0, -'-uuid'.length);
  else if (lower.endsWith('-id')) lower = lower.slice(0, -'-id'.length);
  return DISH_SLUG_ALIASES[lower] ?? lower;
}

export const FALLBACK_INGREDIENT_CODE_MAP: Record<string, string> = {
  'ing-beef': 'BEEF_SLICES',
  'di-pho-beef': 'BEEF_SLICES',
  'di-bbh-beef': 'BEEF_SLICES',
  'ing-pork': 'PORK_GRILLED',
  'di-bc-pork': 'PORK_GRILLED',
  'ing-pork-belly': 'PORK_BELLY',
  'di-bm-pork': 'PORK_BELLY',
  'ing-pork-sausage': 'PORK_SAUSAGE',
  'di-bbh-sausage': 'PORK_SAUSAGE',
  'ing-pork-chop': 'PORK_CHOP',
  'di-ct-pork-chop': 'PORK_CHOP',
  'ing-shrimp': 'SHRIMP',
  'di-gc-shrimp': 'SHRIMP',
  'di-bx-shrimp': 'SHRIMP',
  'ing-chicken': 'CHICKEN',
  'ing-tofu': 'TOFU',
  'di-pc-tofu': 'TOFU',
  'ing-mushrooms': 'MUSHROOMS',
  'di-pc-mushrooms': 'MUSHROOMS',
  'ing-fried-egg': 'FRIED_EGG',
  'di-ct-egg': 'FRIED_EGG',
  'ing-chili': 'FRESH_CHILI',
  'di-pho-chili': 'FRESH_CHILI',
  'di-bc-chili': 'FRESH_CHILI',
  'di-pc-chili': 'FRESH_CHILI',
  'ing-chili-oil': 'CHILI_OIL',
  'di-bbh-chili-oil': 'CHILI_OIL',
  'ing-basil': 'THAI_BASIL',
  'di-pho-basil': 'THAI_BASIL',
  'ing-cilantro': 'CILANTRO',
  'di-bm-cilantro': 'CILANTRO',
  'ing-mint': 'MINT',
  'di-gc-mint': 'MINT',
  'ing-fresh-herbs': 'FRESH_HERBS',
  'di-bc-herbs': 'FRESH_HERBS',
  'di-bx-herbs': 'FRESH_HERBS',
  'ing-bean-sprouts': 'BEAN_SPROUTS',
  'di-pho-sprouts': 'BEAN_SPROUTS',
  'di-bx-sprouts': 'BEAN_SPROUTS',
  'ing-mayonnaise': 'MAYONNAISE',
  'di-bm-mayo': 'MAYONNAISE',
  'ing-scallion-oil': 'SCALLION_OIL',
  'di-ct-scallion-oil': 'SCALLION_OIL',
  'ing-peanut-sauce': 'PEANUT_SAUCE',
  'di-gc-peanut': 'PEANUT_SAUCE',
  'ing-dipping-sauce': 'DIPPING_SAUCE',
  'ing-soy-sauce': 'SOY_DIPPING_SAUCE',
};

function findFallbackDish(dishIdOrSlug: string): FallbackDish | undefined {
  const norm = dishIdOrSlug.toLowerCase().trim();
  const normalizedSlug = normalizeDishSlug(norm);
  return (
    FALLBACK_DISHES.find(
      (d) =>
        d.id.toLowerCase() === norm ||
        d.slug.toLowerCase() === norm ||
        d.slug.toLowerCase() === normalizedSlug
    ) ??
    FALLBACK_DISHES.find(
      (d) => norm.startsWith(`${d.slug}-`) || d.id.toLowerCase().startsWith(norm)
    )
  );
}

function getFallbackDishesResponse(page: number, pageSize: number, search?: string, category?: string) {
  let filtered = FALLBACK_DISHES;

  if (category && category !== 'ALL') {
    filtered = filtered.filter((d) => d.category.toLowerCase() === category.toLowerCase());
  }

  if (search) {
    const s = search.toLowerCase();
    filtered = filtered.filter(
      (d) =>
        d.name.toLowerCase().includes(s) ||
        d.description.toLowerCase().includes(s) ||
        (d.shortDescription && d.shortDescription.toLowerCase().includes(s))
    );
  }

  const total = filtered.length;
  const start = (page - 1) * pageSize;
  const pageItems = filtered.slice(start, start + pageSize);

  const items = pageItems.map((d) => {
    const resolvedImage = resolveDishImagePath(d.slug, d.imagePath);
    return {
      id: d.id,
      slug: d.slug,
      name: d.name,
      description: d.description,
      shortDescription: d.shortDescription ?? d.description,
      imagePath: resolvedImage,
      imageUrl: resolvedImage,
      category: d.category,
      basePrice: d.basePrice,
      currency: d.currency,
      prepTimeMinutes: d.prepTimeMinutes,
      preparationTimeMinutes: d.preparationTimeMinutes ?? d.prepTimeMinutes,
      isAvailable: d.isAvailable,
      allergens: d.allergens,
      dietaryTags: d.dietaryTags,
      isVegetarianFriendly: d.isVegetarianFriendly ?? d.dietaryTags.includes('VEGETARIAN'),
    };
  });

  return {
    items,
    page,
    pageSize,
    total,
  };
}

const PRESET_PROFILE_DEFAULTS: Record<string, Record<string, number>> = {
  AUTHENTIC_VN: { spice_level: 2, sweetness: 2, sourness: 2, fish_sauce_intensity: 3, herb_intensity: 4, oil_richness: 2 },
  KR_INSPIRED: { spice_level: 4, sweetness: 2, sourness: 3, fish_sauce_intensity: 2, herb_intensity: 3, oil_richness: 3 },
  WESTERN_MILD: { spice_level: 1, sweetness: 3, sourness: 2, fish_sauce_intensity: 1, herb_intensity: 2, oil_richness: 2 },
  JP_DELICATE: { spice_level: 0, sweetness: 2, sourness: 1, fish_sauce_intensity: 1, herb_intensity: 2, oil_richness: 1 },
  FR_BALANCED: { spice_level: 1, sweetness: 2, sourness: 2, fish_sauce_intensity: 2, herb_intensity: 3, oil_richness: 2 },
};

function deriveDishAllergensAndDietaryTags(dish: {
  ingredients: Array<{
    ingredient: {
      category: string;
      allergens: Array<{ allergen: { code: string } }>;
      dietaryTags: Array<{ dietaryTag: { code: string } }>;
    };
  }>;
  substitutions?: Array<{
    substituteIngredient?: { code: string } | null;
  }>;
}): { allergens: string[]; dietaryTags: string[] } {
  const allergenSet = new Set<string>();
  const tagSet = new Set<string>();
  let hasAnimalProduct = false;
  let hasEgg = false;
  let hasDairy = false;
  let hasGluten = false;

  for (const di of dish.ingredients) {
    const ing = di.ingredient;
    if (ing.category === 'MEAT' || ing.category === 'SEAFOOD') {
      hasAnimalProduct = true;
    }
    for (const a of ing.allergens ?? []) {
      const code = a.allergen.code;
      allergenSet.add(code);
      if (code === 'FISH' || code === 'SHELLFISH') hasAnimalProduct = true;
      if (code === 'EGG') hasEgg = true;
      if (code === 'DAIRY') hasDairy = true;
      if (code === 'GLUTEN') hasGluten = true;
    }
    for (const t of ing.dietaryTags ?? []) {
      tagSet.add(t.dietaryTag.code);
    }
  }

  if (hasAnimalProduct || hasEgg || hasDairy) {
    tagSet.delete('VEGAN_OPTION');
  }
  if (hasAnimalProduct) {
    tagSet.delete('VEGETARIAN');
  }
  if (hasDairy) {
    tagSet.delete('DAIRY_FREE');
  }
  if (hasGluten) {
    const hasGfSub = (dish.substitutions ?? []).some(
      (s) => s.substituteIngredient?.code === 'GLUTEN_FREE_NOODLES'
    );
    if (!hasGfSub) {
      tagSet.delete('GLUTEN_FREE_OPTION');
    }
  }

  return {
    allergens: Array.from(allergenSet),
    dietaryTags: Array.from(tagSet),
  };
}

function generateFallbackRecommendation(
  dish: FallbackDish,
  tasteProfileCode?: string,
  personalPreferences: Record<string, number> = {}
) {
  const profileDefaults = tasteProfileCode ? (PRESET_PROFILE_DEFAULTS[tasteProfileCode] ?? {}) : {};

  const attributes = dish.tasteConfigurations.map((tc) => {
    const code = tc.code;
    let sourceValue: number;
    let recommendationSource: string;

    if (personalPreferences[code] !== undefined) {
      sourceValue = personalPreferences[code];
      recommendationSource = 'PERSONAL';
    } else if (profileDefaults[code] !== undefined) {
      sourceValue = profileDefaults[code];
      recommendationSource = 'TASTE_PROFILE';
    } else {
      sourceValue = tc.baseValue;
      recommendationSource = 'DISH_DEFAULT';
    }

    const appliedValue = Math.max(tc.minValue, Math.min(tc.maxValue, sourceValue));
    const wasClamped = appliedValue !== sourceValue;

    const opt =
      tc.options.find((o) => o.value === appliedValue) ??
      tc.options.reduce(
        (prev, curr) =>
          Math.abs(curr.value - appliedValue) < Math.abs(prev.value - appliedValue) ? curr : prev,
        tc.options[0]
      );

    return {
      code,
      name: tc.name,
      recommendationSource,
      sourceValue,
      baseValue: tc.baseValue,
      minValue: tc.minValue,
      maxValue: tc.maxValue,
      appliedValue,
      wasClamped,
      customerLabel: opt?.customerLabel ?? `Mức ${appliedValue}`,
    };
  });

  return {
    status: 200,
    body: {
      data: {
        dishId: dish.id,
        attributes,
      },
      error: null,
    },
  };
}

function validateFallbackCustomization(
  dish: FallbackDish,
  tasteValues: Record<string, any> = {},
  ingredientQuantities: Record<string, any> = {},
  substitutionIds: string[] = []
) {
  let customizationPrice = 0;
  const warnings: Array<{ code: string; message: string }> = [];

  for (const [code, val] of Object.entries(tasteValues)) {
    const numVal = Number(val);
    const config = dish.tasteConfigurations.find((c) => c.code === code);
    if (!config) {
      return {
        status: 422,
        body: {
          data: null,
          error: { code: 'INVALID_TASTE_ATTRIBUTE', message: `Taste attribute ${code} is not valid for this dish.` },
        },
      };
    }
    if (numVal < config.minValue || numVal > config.maxValue) {
      return {
        status: 422,
        body: {
          data: null,
          error: { code: 'INVALID_TASTE_VALUE', message: `${config.name} must be between ${config.minValue} and ${config.maxValue}.` },
        },
      };
    }

    const matchingOption = config.options.find((o) => o.value === numVal);
    if (matchingOption) {
      customizationPrice += Number(matchingOption.priceDelta);
    }
  }

  for (const [ingId, qty] of Object.entries(ingredientQuantities)) {
    const numQty = Number(qty);
    const di = dish.ingredients.find((i) => i.ingredientId === ingId || i.dishIngredientId === ingId);
    if (!di) {
      return {
        status: 422,
        body: {
          data: null,
          error: { code: 'INGREDIENT_NOT_IN_DISH', message: 'Ingredient does not belong to this dish.' },
        },
      };
    }

    if (!di.isQuantityAdjustable && numQty !== di.defaultQuantity) {
      return {
        status: 422,
        body: {
          data: null,
          error: { code: 'INGREDIENT_NOT_ADJUSTABLE', message: `Ingredient ${di.name} cannot be adjusted.` },
        },
      };
    }

    if (numQty < di.minQuantity || numQty > di.maxQuantity) {
      return {
        status: 422,
        body: {
          data: null,
          error: { code: 'INVALID_INGREDIENT_QUANTITY', message: `Quantity for ${di.name} must be between ${di.minQuantity} and ${di.maxQuantity}.` },
        },
      };
    }

    const stepDiff = numQty - di.defaultQuantity;
    if (stepDiff > 0) {
      customizationPrice += stepDiff * di.priceDeltaPerStep;
    }
  }

  for (const subId of substitutionIds) {
    const lowerSubId = String(subId).toLowerCase();
    const sub = dish.substitutions.find(
      (s) =>
        s.id === subId ||
        (lowerSubId.includes('tofu') && s.substituteIngredientId === 'ing-tofu')
    );
    if (!sub) {
      return {
        status: 422,
        body: {
          data: null,
          error: { code: 'INVALID_SUBSTITUTION', message: 'Substitution is not available for this dish.' },
        },
      };
    }
    customizationPrice += Number(sub.priceDelta);
  }

  const basePrice = dish.basePrice;
  const finalUnitPrice = Math.max(0, basePrice + customizationPrice);

  const normalizedConfig = {
    dishId: dish.id,
    tasteValues,
    ingredientQuantities,
    substitutionIds,
    finalUnitPrice,
  };
  const hash = crypto.createHash('sha256').update(JSON.stringify(normalizedConfig)).digest('hex');

  return {
    status: 200,
    body: {
      data: {
        valid: true,
        dishId: dish.id,
        basePrice,
        customizationPrice,
        finalUnitPrice,
        currency: dish.currency,
        configurationHash: hash,
        warnings,
        normalizedConfiguration: {
          tasteValues,
          ingredientQuantities,
          substitutionIds,
        },
      },
      error: null,
    },
  };
}

// ── GET /api/dishes ──

dishRoutes.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string, 10) || 12));
    const search = req.query.search as string | undefined;
    const category = req.query.category as string | undefined;

    const body: ApiResponse<{ items: any[]; page: number; pageSize: number; total: number }> =
      await queryWithFallback(
        async () => {
          const where: any = {
            deletedAt: null,
            isAvailable: true,
          };

          if (search) {
            where.OR = [
              { name: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ];
          }

          if (category && category !== 'ALL') {
            where.category = category;
          }

          const [total, dishes] = await Promise.all([
            prisma.dish.count({ where }),
            prisma.dish.findMany({
              where,
              skip: (page - 1) * pageSize,
              take: pageSize,
              orderBy: { createdAt: 'asc' },
              include: {
                ingredients: {
                  include: {
                    ingredient: {
                      include: {
                        allergens: { include: { allergen: true } },
                        dietaryTags: { include: { dietaryTag: true } },
                      },
                    },
                  },
                },
                substitutions: {
                  where: { isAvailable: true },
                  include: {
                    substituteIngredient: true,
                  },
                },
              },
            }),
          ]);

          if (dishes.length === 0) {
            const hasFilter = Boolean(search) || Boolean(category && category !== 'ALL');
            const tableEmpty =
              !hasFilter ||
              (await prisma.dish.count({ where: { deletedAt: null, isAvailable: true } })) === 0;
            if (tableEmpty) {
              return {
                data: getFallbackDishesResponse(page, pageSize, search, category),
                error: null,
              };
            }
          }

          const items = dishes.map((d) => {
            const resolvedImage = resolveDishImagePath(d.slug, d.imagePath ?? '');
            const { allergens, dietaryTags } = deriveDishAllergensAndDietaryTags(d);
            return {
              id: d.id,
              slug: d.slug,
              name: d.name,
              description: d.description,
              shortDescription: d.description ?? undefined,
              imagePath: resolvedImage || d.imagePath,
              imageUrl: resolvedImage || d.imagePath || undefined,
              category: d.category,
              basePrice: Number(d.basePriceMinor),
              currency: d.currency,
              prepTimeMinutes: d.prepTimeMinutes,
              preparationTimeMinutes: d.prepTimeMinutes ?? undefined,
              isAvailable: d.isAvailable,
              allergens,
              dietaryTags,
              isVegetarianFriendly:
                dietaryTags.includes('VEGETARIAN') ||
                d.substitutions.some((s) => s.substituteIngredient?.code === 'TOFU'),
            };
          });

          return {
            data: {
              items,
              page,
              pageSize,
              total,
            },
            error: null,
          };
        },
        () => {
          const fallbackData = getFallbackDishesResponse(page, pageSize, search, category);
          return {
            data: fallbackData,
            error: null,
          };
        }
      );

    res.json(body);
  } catch (err) {
    next(err);
  }
});

// ── GET /api/dishes/:dishIdOrSlug ──

dishRoutes.get('/:dishIdOrSlug', async (req, res, next) => {
  try {
    const dishIdOrSlug = req.params.dishIdOrSlug || (req.params as any).id;
    const normalizedSlug = normalizeDishSlug(dishIdOrSlug);

    const response = await queryWithFallback(
      async () => {
        const dish = await prisma.dish.findFirst({
          where: {
            OR: [{ id: dishIdOrSlug }, { slug: dishIdOrSlug }, { slug: normalizedSlug }],
            deletedAt: null,
          },
          include: {
            tasteConfigurations: {
              include: {
                attribute: true,
                options: {
                  orderBy: { value: 'asc' },
                },
              },
              orderBy: { displayOrder: 'asc' },
            },
            ingredients: {
              include: {
                ingredient: {
                  include: {
                    allergens: { include: { allergen: true } },
                    dietaryTags: { include: { dietaryTag: true } },
                  },
                },
              },
              orderBy: { displayOrder: 'asc' },
            },
            substitutions: {
              where: { isAvailable: true },
              include: {
                originalIngredient: true,
                substituteIngredient: true,
              },
            },
          },
        });

        if (!dish) {
          const fb = findFallbackDish(dishIdOrSlug);
          if (fb) {
            const resolvedFbImage = resolveDishImagePath(fb.slug, fb.imagePath);
            return {
              status: 200,
              body: {
                data: { ...fb, imagePath: resolvedFbImage, imageUrl: resolvedFbImage },
                error: null,
              },
            };
          }
          return {
            status: 404,
            body: {
              data: null,
              error: { code: 'DISH_NOT_FOUND', message: 'Dish not found.' },
            },
          };
        }

        const tasteConfigurations = dish.tasteConfigurations.map((tc) => ({
          attributeId: tc.attributeId,
          code: tc.attribute.code,
          name: tc.attribute.name,
          baseValue: tc.baseValue,
          minValue: tc.minValue,
          maxValue: tc.maxValue,
          isAdjustable: tc.isAdjustable,
          options: tc.options.map((opt) => ({
            value: opt.value,
            customerLabel: opt.customerLabel,
            customerDescription: opt.customerDescription,
            priceDelta: Number(opt.priceDelta),
          })),
        }));

        const ingredients = dish.ingredients.map((di) => ({
          dishIngredientId: di.id,
          ingredientId: di.ingredientId,
          name: di.ingredient.name,
          role: di.role,
          defaultQuantity: Number(di.defaultQuantity),
          minQuantity: Number(di.minQuantity),
          maxQuantity: Number(di.maxQuantity),
          unit: di.unit,
          priceDeltaPerStep: Number(di.priceDeltaPerStep),
          isQuantityAdjustable: di.isQuantityAdjustable,
          isAvailable: di.isAvailable,
        }));

        const substitutions = dish.substitutions.map((sub) => ({
          id: sub.id,
          originalIngredientId: sub.originalIngredientId,
          originalIngredientName: sub.originalIngredient.name,
          substituteIngredientId: sub.substituteIngredientId,
          substituteIngredientName: sub.substituteIngredient.name,
          reason: sub.reason,
          priceDelta: Number(sub.priceDelta),
          isAvailable: sub.isAvailable,
        }));

        const resolvedImage = resolveDishImagePath(dish.slug, dish.imagePath ?? '');
        const { allergens, dietaryTags } = deriveDishAllergensAndDietaryTags(dish);

        const detail = {
          id: dish.id,
          slug: dish.slug,
          name: dish.name,
          description: dish.description,
          shortDescription: dish.description ?? undefined,
          imagePath: resolvedImage || dish.imagePath,
          imageUrl: resolvedImage || dish.imagePath || undefined,
          category: dish.category,
          basePrice: Number(dish.basePriceMinor),
          currency: dish.currency,
          prepTimeMinutes: dish.prepTimeMinutes,
          preparationTimeMinutes: dish.prepTimeMinutes ?? undefined,
          isAvailable: dish.isAvailable,
          allergens,
          dietaryTags,
          isVegetarianFriendly:
            dietaryTags.includes('VEGETARIAN') ||
            dish.substitutions.some((s) => s.substituteIngredient?.code === 'TOFU'),
          tasteConfigurations,
          ingredients,
          substitutions,
        };

        return { status: 200, body: { data: detail, error: null } };
      },
      () => {
        const fb = findFallbackDish(dishIdOrSlug);
        if (!fb) {
          return {
            status: 404,
            body: {
              data: null,
              error: { code: 'DISH_NOT_FOUND', message: 'Dish not found.' },
            },
          };
        }
        const resolvedFbImage = resolveDishImagePath(fb.slug, fb.imagePath);
        return {
          status: 200,
          body: {
            data: { ...fb, imagePath: resolvedFbImage, imageUrl: resolvedFbImage },
            error: null,
          },
        };
      }
    );

    res.status(response.status).json(response.body);
  } catch (err) {
    next(err);
  }
});

// ── POST /api/dishes/:dishId/recommendation & /recommend-taste ──

dishRoutes.post(['/:dishId/recommendation', '/:dishId/recommend-taste'], async (req, res, next) => {
  try {
    const dishId = String(req.params.dishId);
    const normalizedSlug = normalizeDishSlug(dishId);
    const { tasteProfileCode, personalPreferences = {} } = req.body ?? {};

    const response = await queryWithFallback(
      async () => {
        const dish = await prisma.dish.findFirst({
          where: {
            OR: [{ id: dishId }, { slug: dishId }, { slug: normalizedSlug }],
            deletedAt: null,
          },
          include: {
            tasteConfigurations: {
              include: {
                attribute: true,
                options: true,
              },
            },
          },
        });

        if (!dish) {
          const fb = findFallbackDish(dishId);
          if (fb) {
            return generateFallbackRecommendation(fb, tasteProfileCode, personalPreferences);
          }
          return {
            status: 404,
            body: { data: null, error: { code: 'DISH_NOT_FOUND', message: 'Dish not found.' } },
          };
        }

        let profileDefaults: Record<string, number> = {};
        if (tasteProfileCode) {
          const profile = await prisma.tasteProfile.findUnique({
            where: { code: tasteProfileCode },
            include: {
              defaults: {
                include: { attribute: true },
              },
            },
          });

          if (!profile) {
            const presetFallback = PRESET_PROFILE_DEFAULTS[tasteProfileCode];
            const profileCount = presetFallback ? await prisma.tasteProfile.count({ where: { isActive: true } }) : -1;
            if (presetFallback && profileCount === 0) {
              profileDefaults = presetFallback;
            } else {
              return {
                status: 404,
                body: { data: null, error: { code: 'TASTE_PROFILE_NOT_FOUND', message: 'Taste profile not found.' } },
              };
            }
          } else {
            for (const d of profile.defaults) {
              profileDefaults[d.attribute.code] = d.defaultValue;
            }
          }
        }

        const attributes = dish.tasteConfigurations.map((tc) => {
          const code = tc.attribute.code;
          let sourceValue: number;
          let recommendationSource: string;

          if (personalPreferences[code] !== undefined) {
            sourceValue = personalPreferences[code];
            recommendationSource = 'PERSONAL';
          } else if (profileDefaults[code] !== undefined) {
            sourceValue = profileDefaults[code];
            recommendationSource = 'TASTE_PROFILE';
          } else {
            sourceValue = tc.baseValue;
            recommendationSource = 'DISH_DEFAULT';
          }

          const appliedValue = Math.max(tc.minValue, Math.min(tc.maxValue, sourceValue));
          const wasClamped = appliedValue !== sourceValue;

          // Find closest customer label from options
          const opt =
            tc.options.find((o) => o.value === appliedValue) ??
            tc.options.reduce(
              (prev, curr) =>
                Math.abs(curr.value - appliedValue) < Math.abs(prev.value - appliedValue) ? curr : prev,
              tc.options[0]
            );

          return {
            code,
            name: tc.attribute.name,
            recommendationSource,
            sourceValue,
            baseValue: tc.baseValue,
            minValue: tc.minValue,
            maxValue: tc.maxValue,
            appliedValue,
            wasClamped,
            customerLabel: opt?.customerLabel ?? `Mức ${appliedValue}`,
          };
        });

        return {
          status: 200,
          body: {
            data: {
              dishId: dish.id,
              attributes,
            },
            error: null,
          },
        };
      },
      () => {
        const fb = findFallbackDish(dishId);
        if (!fb) {
          return {
            status: 404,
            body: { data: null, error: { code: 'DISH_NOT_FOUND', message: 'Dish not found.' } },
          };
        }
        return generateFallbackRecommendation(fb, tasteProfileCode, personalPreferences);
      }
    );

    res.status(response.status).json(response.body);
  } catch (err) {
    next(err);
  }
});

// ── POST /api/dishes/:dishId/validate-customization ──

dishRoutes.post('/:dishId/validate-customization', async (req, res, next) => {
  try {
    const { dishId } = req.params;
    const normalizedSlug = normalizeDishSlug(dishId);
    const {
      tasteValues = {},
      ingredientQuantities = {},
      substitutionIds = [],
      notes = '',
    } = req.body ?? {};

    const response = await queryWithFallback(
      async () => {
        const dish = await prisma.dish.findFirst({
          where: {
            OR: [{ id: dishId }, { slug: dishId }, { slug: normalizedSlug }],
            deletedAt: null,
          },
          include: {
            tasteConfigurations: {
              include: { attribute: true, options: true },
            },
            ingredients: {
              include: { ingredient: true },
            },
            substitutions: {
              where: { isAvailable: true },
              include: { substituteIngredient: true },
            },
          },
        });

        if (!dish) {
          const fb = findFallbackDish(dishId);
          if (fb) {
            return validateFallbackCustomization(fb, tasteValues, ingredientQuantities, substitutionIds);
          }
          return {
            status: 404,
            body: { data: null, error: { code: 'DISH_NOT_FOUND', message: 'Dish not found.' } },
          };
        }

        if (!dish.isAvailable) {
          return {
            status: 409,
            body: { data: null, error: { code: 'DISH_UNAVAILABLE', message: 'Dish is currently unavailable.' } },
          };
        }

        let customizationPrice = 0;
        const warnings: Array<{ code: string; message: string }> = [];

        // Validate taste values
        for (const [code, val] of Object.entries(tasteValues)) {
          const numVal = Number(val);
          const config = dish.tasteConfigurations.find((c) => c.attribute.code === code);
          if (!config) {
            return {
              status: 422,
              body: {
                data: null,
                error: { code: 'INVALID_TASTE_ATTRIBUTE', message: `Taste attribute ${code} is not valid for this dish.` },
              },
            };
          }
          if (numVal < config.minValue || numVal > config.maxValue) {
            return {
              status: 422,
              body: {
                data: null,
                error: { code: 'INVALID_TASTE_VALUE', message: `${config.attribute.name} must be between ${config.minValue} and ${config.maxValue}.` },
              },
            };
          }

          const matchingOption = config.options.find((o) => o.value === numVal);
          if (matchingOption) {
            customizationPrice += Number(matchingOption.priceDelta);
          }
        }

        // Validate ingredient quantities
        for (const [ingId, qty] of Object.entries(ingredientQuantities)) {
          const numQty = Number(qty);
          const mappedCode = FALLBACK_INGREDIENT_CODE_MAP[ingId.toLowerCase()];
          const di = dish.ingredients.find(
            (i) =>
              i.id === ingId ||
              i.ingredientId === ingId ||
              i.ingredient.code === ingId ||
              (mappedCode && i.ingredient.code === mappedCode)
          );
          if (!di) {
            return {
              status: 422,
              body: {
                data: null,
                error: { code: 'INGREDIENT_NOT_IN_DISH', message: 'Ingredient does not belong to this dish.' },
              },
            };
          }

          if (!di.isQuantityAdjustable && numQty !== Number(di.defaultQuantity)) {
            return {
              status: 422,
              body: {
                data: null,
                error: { code: 'INGREDIENT_NOT_ADJUSTABLE', message: `Ingredient ${di.ingredient.name} cannot be adjusted.` },
              },
            };
          }

          if (numQty < Number(di.minQuantity) || numQty > Number(di.maxQuantity)) {
            return {
              status: 422,
              body: {
                data: null,
                error: { code: 'INVALID_INGREDIENT_QUANTITY', message: `Quantity for ${di.ingredient.name} must be between ${di.minQuantity} and ${di.maxQuantity}.` },
              },
            };
          }

          const stepDiff = numQty - Number(di.defaultQuantity);
          if (stepDiff > 0) {
            customizationPrice += stepDiff * Number(di.priceDeltaPerStep);
          }
        }

        // Validate substitutions
        for (const subId of substitutionIds) {
          const lowerSubId = String(subId).toLowerCase();
          const sub = dish.substitutions.find((s) => {
            if (s.id === subId) return true;
            if (lowerSubId.includes('tofu') && s.substituteIngredient?.code === 'TOFU') return true;
            if (s.substituteIngredient?.code?.toLowerCase() === lowerSubId) return true;
            return false;
          });
          if (!sub) {
            return {
              status: 422,
              body: {
                data: null,
                error: { code: 'INVALID_SUBSTITUTION', message: 'Substitution is not available for this dish.' },
              },
            };
          }
          customizationPrice += Number(sub.priceDelta);
        }

        const basePrice = Number(dish.basePriceMinor);
        const finalUnitPrice = Math.max(0, basePrice + customizationPrice);

        // Compute normalized hash
        const normalizedConfig = {
          dishId: dish.id,
          tasteValues,
          ingredientQuantities,
          substitutionIds,
          finalUnitPrice,
        };
        const hash = crypto.createHash('sha256').update(JSON.stringify(normalizedConfig)).digest('hex');

        return {
          status: 200,
          body: {
            data: {
              valid: true,
              dishId: dish.id,
              basePrice,
              customizationPrice,
              finalUnitPrice,
              currency: dish.currency,
              configurationHash: hash,
              warnings,
              normalizedConfiguration: {
                tasteValues,
                ingredientQuantities,
                substitutionIds,
              },
            },
            error: null,
          },
        };
      },
      () => {
        const fb = findFallbackDish(dishId);
        if (!fb) {
          return {
            status: 404,
            body: { data: null, error: { code: 'DISH_NOT_FOUND', message: 'Dish not found.' } },
          };
        }
        return validateFallbackCustomization(fb, tasteValues, ingredientQuantities, substitutionIds);
      }
    );

    res.status(response.status).json(response.body);
  } catch (err) {
    next(err);
  }
});
