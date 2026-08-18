export interface MenuItemLite {
  id: string;
  name: string;
  price: string;
  categoryId: string;
  vegType: 'VEG' | 'NON_VEG';
  isExtra: boolean;
  available: boolean;
  active: boolean;
}

export interface CategoryLite {
  id: string;
  name: string;
  sortOrder: number;
  items: MenuItemLite[];
}

export interface SlotLite {
  id: string;
  mealType: 'LUNCH' | 'DINNER';
  startTime: string;
  endTime: string;
  capacity: number;
  availability: { capacity: number; used: number; available: number } | null;
}

export interface AddressLite {
  id: string;
  label: string;
  fullAddress: string;
  area: string;
  city: string;
  pincode: string;
  isDefault: boolean;
}

/** One (date, mealType) pair the customer wants to configure a meal for. */
export interface MealSlotKey {
  date: string; // ISO yyyy-mm-dd
  mealType: 'LUNCH' | 'DINNER';
}

export interface MealDraft extends MealSlotKey {
  deliverySlotId: string | null;
  isStandard: boolean;
  items: { menuItemId: string; quantity: number; isExtra: boolean }[];
  instructions: string;
}

export function mealSlotId(key: MealSlotKey) {
  return `${key.date}__${key.mealType}`;
}
