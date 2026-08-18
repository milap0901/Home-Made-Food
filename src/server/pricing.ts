import { prisma } from '@/lib/prisma';
import { getSettings } from '@/server/business-rules';
import { computeDiscount as computeDiscountPure, computeTotals as computeTotalsPure } from '@/server/pure';

export interface MealItemInput {
  menuItemId: string;
  quantity: number;
  isExtra: boolean;
}

export interface MealInput {
  date: string; // ISO date
  mealType: 'LUNCH' | 'DINNER';
  deliverySlotId: string;
  addressId: string;
  isStandard: boolean;
  items: MealItemInput[];
  instructions?: string;
}

export interface PricedMeal extends MealInput {
  price: number;
  lineItems: { menuItemId: string; name: string; quantity: number; unitPrice: number; isExtra: boolean }[];
}

/** Recomputes the price of a single meal from live menu-item prices. Never trust client prices. */
export async function priceMeal(meal: MealInput): Promise<PricedMeal> {
  if (meal.isStandard) {
    const standard = await prisma.standardTiffin.findFirst({
      where: { active: true },
      include: { items: { include: { menuItem: true } } },
    });
    if (!standard) throw new Error('Standard Tiffin is not currently available.');

    let price = Number(standard.price);
    const lineItems = standard.items.map((si) => ({
      menuItemId: si.menuItemId,
      name: si.menuItem.name,
      quantity: si.quantity,
      unitPrice: 0,
      isExtra: false,
    }));

    // Extras selected on top of standard tiffin still priced individually.
    const extraIds = meal.items.filter((i) => i.isExtra).map((i) => i.menuItemId);
    if (extraIds.length) {
      const extraItems = await prisma.menuItem.findMany({
        where: { id: { in: extraIds }, active: true, available: true },
      });
      for (const inputItem of meal.items.filter((i) => i.isExtra)) {
        const menuItem = extraItems.find((m) => m.id === inputItem.menuItemId);
        if (!menuItem) throw new Error('One of the selected extras is unavailable.');
        const lineTotal = Number(menuItem.price) * inputItem.quantity;
        price += lineTotal;
        lineItems.push({
          menuItemId: menuItem.id,
          name: menuItem.name,
          quantity: inputItem.quantity,
          unitPrice: Number(menuItem.price),
          isExtra: true,
        });
      }
    }

    return { ...meal, price, lineItems };
  }

  // Custom meal: price every selected item from the live menu.
  if (!meal.items.length) throw new Error('Please select at least one food item.');

  const ids = meal.items.map((i) => i.menuItemId);
  const menuItems = await prisma.menuItem.findMany({
    where: { id: { in: ids }, active: true, available: true },
  });

  if (menuItems.length !== new Set(ids).size) {
    throw new Error('One or more selected items are currently unavailable.');
  }

  let price = 0;
  const lineItems = meal.items.map((inputItem) => {
    const menuItem = menuItems.find((m) => m.id === inputItem.menuItemId)!;
    const lineTotal = Number(menuItem.price) * inputItem.quantity;
    price += lineTotal;
    return {
      menuItemId: menuItem.id,
      name: menuItem.name,
      quantity: inputItem.quantity,
      unitPrice: Number(menuItem.price),
      isExtra: inputItem.isExtra,
    };
  });

  return { ...meal, price, lineItems };
}

export interface BookingTotals {
  subtotal: number;
  deliveryFee: number;
  discount: number;
  tax: number;
  total: number;
}

export async function priceBooking(
  pricedMeals: PricedMeal[],
  couponCode: string | undefined,
  rawDeliveryFee: number
): Promise<{ totals: BookingTotals; coupon: { id: string; code: string } | null }> {
  const settings = await getSettings();
  const subtotal = pricedMeals.reduce((sum, m) => sum + m.price, 0);

  const freeThreshold = Number(settings.freeDeliveryThreshold);
  const deliveryFee = freeThreshold > 0 && subtotal >= freeThreshold ? 0 : rawDeliveryFee;

  let discount = 0;
  let coupon: { id: string; code: string } | null = null;

  if (couponCode) {
    const c = await prisma.coupon.findUnique({ where: { code: couponCode.toUpperCase().trim() } });
    if (!c || !c.active) throw new Error('Invalid coupon code.');
    if (c.expiresAt && c.expiresAt < new Date()) throw new Error('This coupon has expired.');
    if (c.usageLimit !== null && c.usedCount >= c.usageLimit) throw new Error('This coupon has reached its usage limit.');
    if (subtotal < Number(c.minOrderAmount)) {
      throw new Error(`Minimum order of ₹${c.minOrderAmount} required for this coupon.`);
    }
    discount = computeDiscountPure(subtotal, c.discountType, Number(c.discountValue), c.maxDiscount ? Number(c.maxDiscount) : null);
    coupon = { id: c.id, code: c.code };
  }

  const { tax, total } = computeTotalsPure({ subtotal, deliveryFee, discount, taxPercent: Number(settings.taxPercent) });

  if (Number(settings.minOrderAmount) > 0 && subtotal < Number(settings.minOrderAmount)) {
    throw new Error(`Minimum order amount is ₹${settings.minOrderAmount}.`);
  }
  if (settings.maxOrderAmount && subtotal > Number(settings.maxOrderAmount)) {
    throw new Error(`Maximum order amount is ₹${settings.maxOrderAmount}.`);
  }

  return { totals: { subtotal, deliveryFee, discount, tax, total }, coupon };
}

/** Sums per-meal delivery charges based on each meal's delivery address's service area. */
export async function computeDeliveryFee(addressIds: string[]): Promise<number> {
  const addresses = await prisma.address.findMany({ where: { id: { in: [...new Set(addressIds)] } } });
  const areas = await prisma.deliveryArea.findMany({ where: { active: true } });
  let fee = 0;
  for (const addressId of addressIds) {
    const address = addresses.find((a) => a.id === addressId);
    if (!address) continue;
    const area = areas.find((ar) => ar.pincodes.includes(address.pincode));
    fee += area ? Number(area.deliveryCharge) : 0;
  }
  return fee;
}
