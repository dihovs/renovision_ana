// Typical room sizes the chat may fall back on when a customer doesn't know
// theirs. It reads what is in the room to pick a row, says the size out loud and
// asks if it is close; until the customer confirms, it counts as a guess
// (size_uncertain in risk.ts). Change a row here if it doesn't match local homes.
//
// Checked 2026-12-23 against published typical ranges: Bob Vila and Modernize
// for bathrooms (shower bath 25-40 sq ft, full bath 40-60, separate tub and
// shower 75-100+), Angi for kitchens (70-125, 100-250, 250+) and basements
// (500-1,000, about 1,000, 1,500+).
export type RoomSize = { room: string; clues: string; size: string; sqFt: number };

export const TYPICAL_ROOM_SIZES: RoomSize[] = [
  { room: "bathroom", clues: "toilet and sink only", size: "5 x 5 ft", sqFt: 25 },
  { room: "bathroom", clues: "small: shower and toilet, no tub", size: "5 x 7 ft", sqFt: 35 },
  { room: "bathroom", clues: "medium: one bathtub (with or without a shower over it), toilet, vanity", size: "5 x 8 ft", sqFt: 40 },
  { room: "bathroom", clues: "large: separate shower and bathtub or hot tub, cabinets or double vanity, toilet", size: "10 x 10 ft", sqFt: 100 },
  { room: "kitchen", clues: "small: cabinets on one wall or a narrow galley, no table", size: "10 x 10 ft", sqFt: 100 },
  { room: "kitchen", clues: "medium: L or U of cabinets, room for a small table", size: "12 x 14 ft", sqFt: 168 },
  { room: "kitchen", clues: "large: island plus an eating area", size: "15 x 20 ft", sqFt: 300 },
  { room: "basement", clues: "one finished room only", size: "15 x 20 ft", sqFt: 300 },
  { room: "basement", clues: "small: partial basement, or one or two rooms", size: "20 x 30 ft", sqFt: 600 },
  { room: "basement", clues: "medium: full basement with a family room, a bedroom and a bathroom", size: "25 x 40 ft", sqFt: 1000 },
  { room: "basement", clues: "large: full basement with several bedrooms and a separate laundry or storage room", size: "30 x 50 ft", sqFt: 1500 },
];

export const ROOM_SIZE_GUIDE = TYPICAL_ROOM_SIZES.map(
  (r) => `- ${r.room}, ${r.clues}: about ${r.size} (${r.sqFt} sq ft)`,
).join("\n");
