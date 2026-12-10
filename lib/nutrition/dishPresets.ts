export interface DishPreset {
  name: string;
  lookupName: string;
  weightGrams: number;
  singlePieceGrams: number;
  defaultPieces: number;
  pieceLabel: string;
}

export const QUICK_WEIGHT_PILLS_GRAMS = [50, 100, 150, 250] as const;

export const QUICK_DISH_PRESETS: DishPreset[] = [
  {
    name: '2 Boiled Eggs',
    lookupName: 'Boiled Egg',
    weightGrams: 100,
    singlePieceGrams: 50,
    defaultPieces: 2,
    pieceLabel: 'Egg',
  },
  {
    name: 'Idli',
    lookupName: 'Idli',
    weightGrams: 120,
    singlePieceGrams: 40,
    defaultPieces: 2,
    pieceLabel: 'Idli',
  },
  {
    name: 'Plain Dosa',
    lookupName: 'Plain Dosa',
    weightGrams: 120,
    singlePieceGrams: 120,
    defaultPieces: 1,
    pieceLabel: 'Dosa',
  },
  {
    name: 'Sambar',
    lookupName: 'Sambar',
    weightGrams: 150,
    singlePieceGrams: 150,
    defaultPieces: 1,
    pieceLabel: 'Bowl',
  },
  {
    name: 'Chapati',
    lookupName: 'Chapati',
    weightGrams: 80,
    singlePieceGrams: 40,
    defaultPieces: 2,
    pieceLabel: 'Chapati',
  },
  {
    name: 'Dal',
    lookupName: 'Dal',
    weightGrams: 150,
    singlePieceGrams: 150,
    defaultPieces: 1,
    pieceLabel: 'Bowl',
  },
  {
    name: 'Paneer Curry',
    lookupName: 'Paneer Curry',
    weightGrams: 150,
    singlePieceGrams: 150,
    defaultPieces: 1,
    pieceLabel: 'Serving',
  },
  {
    name: 'Chicken Curry',
    lookupName: 'Chicken Curry',
    weightGrams: 180,
    singlePieceGrams: 180,
    defaultPieces: 1,
    pieceLabel: 'Serving',
  },
  {
    name: 'Chicken Biryani',
    lookupName: 'Chicken Biryani',
    weightGrams: 250,
    singlePieceGrams: 250,
    defaultPieces: 1,
    pieceLabel: 'Plate',
  },
  {
    name: 'Steamed Rice',
    lookupName: 'Steamed Rice',
    weightGrams: 150,
    singlePieceGrams: 150,
    defaultPieces: 1,
    pieceLabel: 'Bowl',
  },
  {
    name: 'Greek Yogurt',
    lookupName: 'Greek Yogurt',
    weightGrams: 150,
    singlePieceGrams: 150,
    defaultPieces: 1,
    pieceLabel: 'Cup',
  },
  {
    name: 'Grilled Chicken Breast',
    lookupName: 'Grilled Chicken Breast',
    weightGrams: 150,
    singlePieceGrams: 150,
    defaultPieces: 1,
    pieceLabel: 'Piece',
  },
];

const PIECE_WEIGHT_RULES: { keywords: string[]; gramsPerPiece: number; label: string }[] = [
  { keywords: ['boiled egg', 'egg', 'omelette'], gramsPerPiece: 50, label: 'Egg' },
  { keywords: ['idli', 'idly'], gramsPerPiece: 40, label: 'Idli' },
  { keywords: ['chapati', 'roti', 'phulka'], gramsPerPiece: 40, label: 'Chapati' },
  { keywords: ['masala dosa'], gramsPerPiece: 160, label: 'Dosa' },
  { keywords: ['dosa', 'dosai'], gramsPerPiece: 120, label: 'Dosa' },
  { keywords: ['paratha', 'parotta'], gramsPerPiece: 80, label: 'Paratha' },
  { keywords: ['sambar', 'sambhar'], gramsPerPiece: 150, label: 'Bowl' },
  { keywords: ['dal', 'daal', 'lentil'], gramsPerPiece: 150, label: 'Bowl' },
  { keywords: ['paneer curry', 'paneer masala', 'palak paneer'], gramsPerPiece: 150, label: 'Serving' },
  { keywords: ['paneer'], gramsPerPiece: 100, label: 'Serving' },
  { keywords: ['chicken curry'], gramsPerPiece: 180, label: 'Serving' },
  { keywords: ['biryani', 'biriyani', 'pulao'], gramsPerPiece: 250, label: 'Plate' },
  { keywords: ['steamed rice', 'white rice', 'rice'], gramsPerPiece: 150, label: 'Bowl' },
  { keywords: ['greek yogurt', 'yogurt', 'curd'], gramsPerPiece: 150, label: 'Cup' },
  { keywords: ['chicken breast', 'grilled chicken'], gramsPerPiece: 150, label: 'Piece' },
  { keywords: ['banana'], gramsPerPiece: 118, label: 'Banana' },
  { keywords: ['apple'], gramsPerPiece: 182, label: 'Apple' },
  { keywords: ['bread', 'toast', 'slice'], gramsPerPiece: 30, label: 'Slice' },
  { keywords: ['vada', 'medu vada'], gramsPerPiece: 50, label: 'Vada' },
  { keywords: ['samosa'], gramsPerPiece: 65, label: 'Samosa' },
];

/**
 * Strip leading numeric counts such as "2 Boiled Eggs" -> "Boiled Eggs"
 * so piece-count scaling does not double-count embedded numbers.
 */
export function stripLeadingQuantity(foodName: string): string {
  return foodName.replace(/^\s*\d+(\.\d+)?\s*[x×]?\s+/i, '').trim();
}

export function resolveStandardPieceInfo(foodName: string): {
  gramsPerPiece: number;
  label: string;
} {
  const normalized = foodName.toLowerCase().trim();
  if (!normalized) {
    return { gramsPerPiece: 100, label: 'item' };
  }
  for (const rule of PIECE_WEIGHT_RULES) {
    if (rule.keywords.some((kw) => normalized.includes(kw))) {
      return { gramsPerPiece: rule.gramsPerPiece, label: rule.label };
    }
  }
  return { gramsPerPiece: 100, label: 'serving' };
}
