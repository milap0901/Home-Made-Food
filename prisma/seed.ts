import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ---------- Business settings ----------
  await prisma.businessSetting.upsert({
    where: { id: 'singleton' },
    create: {
      id: 'singleton',
      businessName: 'Homemade Tiffin',
      phone: '+91 98765 43210',
      email: 'hello@homemadetiffin.local',
      address: 'Satellite, Ahmedabad, Gujarat',
      taxPercent: 0,
      freeDeliveryThreshold: 300,
      minOrderAmount: 0,
      lunchCutoffTime: '20:00',
      dinnerCutoffTime: '14:00',
      modifyCutoffHours: 12,
      weeklyClosedDays: [0], // Sunday closed
    },
    update: {},
  });

  // ---------- Categories ----------
  const categoryNames = ['Roti & Bread', 'Sabji', 'Dal', 'Rice', 'Salad & Sides', 'Drinks', 'Sweets', 'Extras'];
  const categories: Record<string, string> = {};
  for (const [i, name] of categoryNames.entries()) {
    const cat = await prisma.menuCategory.upsert({
      where: { name },
      create: { name, sortOrder: i },
      update: { sortOrder: i },
    });
    categories[name] = cat.id;
  }

  // ---------- Menu items ----------
  const items = [
    { name: 'Roti', category: 'Roti & Bread', price: 10, vegType: 'VEG' as const },
    { name: 'Paratha', category: 'Roti & Bread', price: 15, vegType: 'VEG' as const },
    { name: 'Thepla', category: 'Roti & Bread', price: 15, vegType: 'VEG' as const },
    { name: 'Aloo Sabji', category: 'Sabji', price: 40, vegType: 'VEG' as const },
    { name: 'Bhindi', category: 'Sabji', price: 45, vegType: 'VEG' as const },
    { name: 'Mix Veg', category: 'Sabji', price: 45, vegType: 'VEG' as const },
    { name: 'Paneer Sabji', category: 'Sabji', price: 70, vegType: 'VEG' as const },
    { name: 'Dal Tadka', category: 'Dal', price: 35, vegType: 'VEG' as const },
    { name: 'Gujarati Dal', category: 'Dal', price: 35, vegType: 'VEG' as const },
    { name: 'Plain Rice', category: 'Rice', price: 25, vegType: 'VEG' as const },
    { name: 'Jeera Rice', category: 'Rice', price: 30, vegType: 'VEG' as const },
    { name: 'Salad', category: 'Salad & Sides', price: 15, vegType: 'VEG' as const, isExtra: true },
    { name: 'Pickle', category: 'Salad & Sides', price: 5, vegType: 'VEG' as const, isExtra: true },
    { name: 'Chaas', category: 'Drinks', price: 15, vegType: 'VEG' as const, isExtra: true },
    { name: 'Sweet', category: 'Sweets', price: 25, vegType: 'VEG' as const, isExtra: true },
    { name: 'Extra Roti', category: 'Extras', price: 10, vegType: 'VEG' as const, isExtra: true },
  ];

  const itemIds: Record<string, string> = {};
  for (const item of items) {
    const created = await prisma.menuItem.upsert({
      where: { id: `${item.category}-${item.name}`.replace(/\s+/g, '') },
      create: {
        id: `${item.category}-${item.name}`.replace(/\s+/g, ''),
        name: item.name,
        categoryId: categories[item.category],
        price: item.price,
        vegType: item.vegType,
        isExtra: item.isExtra ?? false,
      },
      update: { price: item.price },
    });
    itemIds[item.name] = created.id;
  }

  // ---------- Standard Tiffin ----------
  const existingStandard = await prisma.standardTiffin.findFirst();
  if (!existingStandard) {
    await prisma.standardTiffin.create({
      data: {
        name: 'Standard Tiffin',
        description: '4 Roti, Dal, Sabji, Rice & Salad — our most popular everyday tiffin.',
        price: 120,
        items: {
          create: [
            { menuItemId: itemIds['Roti'], quantity: 4 },
            { menuItemId: itemIds['Dal Tadka'], quantity: 1 },
            { menuItemId: itemIds['Aloo Sabji'], quantity: 1 },
            { menuItemId: itemIds['Plain Rice'], quantity: 1 },
            { menuItemId: itemIds['Salad'], quantity: 1 },
          ],
        },
      },
    });
  }

  // ---------- Delivery slots ----------
  const slotDefs = [
    { mealType: 'LUNCH' as const, startTime: '11:30', endTime: '12:00', capacity: 15 },
    { mealType: 'LUNCH' as const, startTime: '12:00', endTime: '12:30', capacity: 15 },
    { mealType: 'LUNCH' as const, startTime: '12:30', endTime: '13:00', capacity: 15 },
    { mealType: 'LUNCH' as const, startTime: '13:00', endTime: '13:30', capacity: 10 },
    { mealType: 'DINNER' as const, startTime: '18:30', endTime: '19:00', capacity: 15 },
    { mealType: 'DINNER' as const, startTime: '19:00', endTime: '19:30', capacity: 15 },
    { mealType: 'DINNER' as const, startTime: '19:30', endTime: '20:00', capacity: 10 },
    { mealType: 'DINNER' as const, startTime: '20:00', endTime: '20:30', capacity: 10 },
  ];
  for (const slot of slotDefs) {
    const existing = await prisma.deliverySlot.findFirst({ where: { mealType: slot.mealType, startTime: slot.startTime } });
    if (!existing) await prisma.deliverySlot.create({ data: slot });
  }

  // ---------- Delivery areas ----------
  const areaDefs = [
    { name: 'Satellite', pincodes: ['380015'], deliveryCharge: 0 },
    { name: 'Vastrapur', pincodes: ['380015', '380054'], deliveryCharge: 0 },
    { name: 'Navrangpura', pincodes: ['380009'], deliveryCharge: 10 },
    { name: 'Bodakdev', pincodes: ['380054'], deliveryCharge: 10 },
  ];
  for (const area of areaDefs) {
    const existing = await prisma.deliveryArea.findFirst({ where: { name: area.name } });
    if (!existing) await prisma.deliveryArea.create({ data: area });
  }

  // ---------- Meal plans ----------
  const planDefs = [
    { name: 'Weekly Lunch Plan', type: 'WEEKLY' as const, price: 700, numberOfMeals: 7, allowedMealTypes: ['LUNCH' as const], durationDays: 7 },
    { name: 'Monthly Lunch Plan', type: 'MONTHLY' as const, price: 2800, numberOfMeals: 30, allowedMealTypes: ['LUNCH' as const], durationDays: 30 },
    { name: 'Monthly Lunch + Dinner Plan', type: 'MONTHLY' as const, price: 5200, numberOfMeals: 60, allowedMealTypes: ['LUNCH' as const, 'DINNER' as const], durationDays: 30 },
  ];
  for (const plan of planDefs) {
    const existing = await prisma.mealPlan.findFirst({ where: { name: plan.name } });
    if (!existing) await prisma.mealPlan.create({ data: plan });
  }

  // ---------- Demo admin ----------
  const adminEmail = process.env.DEMO_ADMIN_EMAIL ?? 'admin@tiffin.local';
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD ?? 'Admin@12345';
  await prisma.user.upsert({
    where: { email: adminEmail },
    create: {
      name: 'Admin',
      email: adminEmail,
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: 'ADMIN',
    },
    update: {},
  });

  // ---------- Demo customer ----------
  const customerPasswordHash = await bcrypt.hash('Customer@123', 10);
  const customer = await prisma.user.upsert({
    where: { email: 'customer@tiffin.local' },
    create: {
      name: 'Demo Customer',
      email: 'customer@tiffin.local',
      phone: '9876500000',
      passwordHash: customerPasswordHash,
      role: 'CUSTOMER',
    },
    update: {},
  });

  const existingAddress = await prisma.address.findFirst({ where: { userId: customer.id } });
  if (!existingAddress) {
    await prisma.address.create({
      data: {
        userId: customer.id,
        label: 'Home',
        fullAddress: '12 Green Society',
        area: 'Satellite',
        city: 'Ahmedabad',
        state: 'Gujarat',
        pincode: '380015',
        isDefault: true,
      },
    });
  }

  // ---------- Daily menus for the next 7 days ----------
  const menuRotation = [
    { lunch: ['Roti', 'Dal Tadka', 'Aloo Sabji', 'Plain Rice'], dinner: ['Roti', 'Gujarati Dal', 'Bhindi'] },
    { lunch: ['Roti', 'Gujarati Dal', 'Bhindi', 'Jeera Rice'], dinner: ['Roti', 'Dal Tadka', 'Mix Veg'] },
    { lunch: ['Paratha', 'Dal Tadka', 'Paneer Sabji', 'Plain Rice'], dinner: ['Roti', 'Gujarati Dal', 'Aloo Sabji'] },
  ];
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setUTCDate(date.getUTCDate() + i);
    date.setUTCHours(0, 0, 0, 0);
    const rotation = menuRotation[i % menuRotation.length];

    for (const mealType of ['LUNCH', 'DINNER'] as const) {
      const names = mealType === 'LUNCH' ? rotation.lunch : rotation.dinner;
      const existing = await prisma.dailyMenu.findUnique({ where: { date_mealType: { date, mealType } } });
      if (!existing) {
        await prisma.dailyMenu.create({
          data: {
            date,
            mealType,
            items: { create: names.map((n) => ({ menuItemId: itemIds[n] })) },
          },
        });
      }
    }
  }

  // ---------- Coupons ----------
  const existingCoupon = await prisma.coupon.findUnique({ where: { code: 'WELCOME50' } });
  if (!existingCoupon) {
    await prisma.coupon.create({
      data: { code: 'WELCOME50', discountType: 'FIXED', discountValue: 50, minOrderAmount: 100, usageLimit: 100 },
    });
  }

  console.log('Seed complete.');
  console.log(`Demo admin: ${adminEmail} / ${adminPassword}`);
  console.log('Demo customer: customer@tiffin.local / Customer@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
