import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name is too short').max(100),
  email: z.string().email(),
  phone: z.string().min(10).max(15).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const addressSchema = z.object({
  label: z.string().min(1).max(50),
  fullAddress: z.string().min(5).max(300),
  area: z.string().min(1).max(100),
  city: z.string().min(1).max(100),
  state: z.string().min(1).max(100),
  pincode: z.string().min(4).max(10),
  landmark: z.string().max(200).optional(),
  instructions: z.string().max(300).optional(),
  isDefault: z.boolean().optional(),
});

export const mealItemSchema = z.object({
  menuItemId: z.string().cuid(),
  quantity: z.number().int().min(1).max(20),
  isExtra: z.boolean(),
});

export const mealInputSchema = z.object({
  date: z.string(), // ISO date string
  mealType: z.enum(['LUNCH', 'DINNER']),
  deliverySlotId: z.string().cuid(),
  addressId: z.string().cuid(),
  isStandard: z.boolean(),
  items: z.array(mealItemSchema),
  instructions: z.string().max(300).optional(),
});

export const createBookingSchema = z.object({
  meals: z.array(mealInputSchema).min(1, 'Select at least one meal to book'),
  couponCode: z.string().max(30).optional(),
});

export const modifyMealSchema = z.object({
  deliverySlotId: z.string().cuid().optional(),
  addressId: z.string().cuid().optional(),
  isStandard: z.boolean().optional(),
  items: z.array(mealItemSchema).optional(),
  instructions: z.string().max(300).optional(),
});

export const verifyPaymentSchema = z.object({
  bookingId: z.string().cuid(),
  orderId: z.string(),
  paymentId: z.string(),
  signature: z.string().optional(),
});

export const savedMealSchema = z.object({
  name: z.string().min(1).max(50),
  items: z.array(z.object({ menuItemId: z.string().cuid(), quantity: z.number().int().min(1).max(20) })),
});

export const couponValidateSchema = z.object({
  code: z.string().min(1).max(30),
  subtotal: z.number().min(0),
});

export const menuItemAdminSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  categoryId: z.string().cuid(),
  price: z.number().min(0),
  imageUrl: z.string().url().optional().or(z.literal('')),
  vegType: z.enum(['VEG', 'NON_VEG']),
  available: z.boolean(),
  active: z.boolean(),
  isExtra: z.boolean(),
});

export const categoryAdminSchema = z.object({
  name: z.string().min(1).max(100),
  sortOrder: z.number().int().default(0),
  active: z.boolean(),
});

export const deliverySlotAdminSchema = z.object({
  mealType: z.enum(['LUNCH', 'DINNER']),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  capacity: z.number().int().min(1),
  active: z.boolean(),
});

export const deliveryAreaAdminSchema = z.object({
  name: z.string().min(1).max(100),
  pincodes: z.array(z.string().min(4).max(10)).min(1),
  deliveryCharge: z.number().min(0),
  active: z.boolean(),
});

export const dailyMenuAdminSchema = z.object({
  date: z.string(),
  mealType: z.enum(['LUNCH', 'DINNER']),
  menuItemIds: z.array(z.string().cuid()),
});

export const couponAdminSchema = z.object({
  code: z.string().min(2).max(30),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.number().min(0),
  minOrderAmount: z.number().min(0).default(0),
  maxDiscount: z.number().min(0).optional(),
  expiresAt: z.string().optional(),
  usageLimit: z.number().int().min(1).optional(),
  active: z.boolean(),
});

export const businessSettingsSchema = z.object({
  businessName: z.string().min(1).max(150),
  logoUrl: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  currency: z.string().default('INR'),
  taxPercent: z.number().min(0).max(100),
  freeDeliveryThreshold: z.number().min(0),
  minOrderAmount: z.number().min(0),
  maxOrderAmount: z.number().min(0).optional(),
  lunchCutoffTime: z.string().regex(/^\d{2}:\d{2}$/),
  dinnerCutoffTime: z.string().regex(/^\d{2}:\d{2}$/),
  modifyCutoffHours: z.number().int().min(0),
  weeklyClosedDays: z.array(z.number().int().min(0).max(6)),
});

export const bookingStatusUpdateSchema = z.object({
  status: z.enum(['SCHEDULED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'DELIVERED', 'SKIPPED', 'CANCELLED']),
});
