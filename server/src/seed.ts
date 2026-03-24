/**
 * Seed script - creates demo data for the Building Management System
 * Run with: npx tsx server/src/seed.ts
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from './config/index.js';
import { TenantSchema } from './models/master/tenant.model.js';
import { UserSchema } from './models/tenant/user.model.js';
import { BuildingSchema } from './models/tenant/building.model.js';
import { ApartmentSchema } from './models/tenant/apartment.model.js';
import { ServiceRequestSchema } from './models/tenant/serviceRequest.model.js';
import { PaymentSchema } from './models/tenant/payment.model.js';
import { NotificationSchema } from './models/tenant/notification.model.js';
import { CommitteeMessageSchema } from './models/tenant/committeeMessage.model.js';
import { RoomSchema } from './models/tenant/room.model.js';
import { RoomBookingSchema } from './models/tenant/roomBooking.model.js';

const SALT_ROUNDS = 12;

async function seed() {
  console.log('🌱 Starting seed...');
  console.log(`📡 Connecting to MongoDB at ${config.mongoUri}...`);

  await mongoose.connect(config.mongoUri, { dbName: config.masterDbName });
  console.log('✅ Connected to MongoDB');

  const masterDb = mongoose.connection;

  // ============ CLEAN UP ============
  console.log('🧹 Cleaning up existing demo data...');
  const TenantModel = masterDb.models.Tenant || masterDb.model('Tenant', TenantSchema);

  const existingTenant = await TenantModel.findOne({ slug: 'demo' });
  if (existingTenant) {
    // Drop the tenant database
    try {
      const tenantDb = mongoose.connection.useDb(existingTenant.dbName, { useCache: false });
      await tenantDb.dropDatabase();
      console.log(`  Dropped database: ${existingTenant.dbName}`);
    } catch {
      console.log('  Could not drop tenant DB (may not exist)');
    }
    await TenantModel.deleteOne({ _id: existingTenant._id });
    console.log('  Deleted existing demo tenant');
  }

  // ============ CREATE TENANT ============
  console.log('🏢 Creating demo tenant...');
  const tenant = await TenantModel.create({
    name: 'חברת ניהול דמו',
    slug: 'demo',
    dbName: 'buildings_demo',
    contactEmail: 'admin@demo.co.il',
    contactPhone: '03-1234567',
    address: 'רחוב הדמו 1, תל אביב',
    plan: 'pro',
    isActive: true,
    settings: {
      defaultLanguage: 'he',
      currency: 'ILS',
      timezone: 'Asia/Jerusalem',
    },
  });
  console.log(`  ✅ Tenant created: ${tenant.name} (slug: demo)`);

  // ============ SETUP TENANT DB ============
  const tenantDb = mongoose.connection.useDb('buildings_demo', { useCache: true });

  // Register models on tenant DB
  const User = tenantDb.models.User || tenantDb.model('User', UserSchema);
  const Building = tenantDb.models.Building || tenantDb.model('Building', BuildingSchema);
  const Apartment = tenantDb.models.Apartment || tenantDb.model('Apartment', ApartmentSchema);
  const ServiceRequest = tenantDb.models.ServiceRequest || tenantDb.model('ServiceRequest', ServiceRequestSchema);
  const Payment = tenantDb.models.Payment || tenantDb.model('Payment', PaymentSchema);
  const Notification = tenantDb.models.Notification || tenantDb.model('Notification', NotificationSchema);
  const CommitteeMessage = tenantDb.models.CommitteeMessage || tenantDb.model('CommitteeMessage', CommitteeMessageSchema);
  const Room = tenantDb.models.Room || tenantDb.model('Room', RoomSchema);
  const RoomBooking = tenantDb.models.RoomBooking || tenantDb.model('RoomBooking', RoomBookingSchema);

  // ============ CREATE BUILDINGS ============
  console.log('🏗️ Creating buildings...');
  const building1 = await Building.create({
    name: 'מגדלי הים התיכון',
    address: { street: 'רוטשילד 22', city: 'תל אביב', zipCode: '6688101' },
    floors: 12,
    totalApartments: 48,
    monthlyFee: 850,
    commonAreas: ['לובי', 'חדר כושר', 'גג משותף', 'מחסן אופניים', 'חניון'],
    isActive: true,
  });

  const building2 = await Building.create({
    name: 'פארק הכרמל',
    address: { street: 'הנשיא 15', city: 'חיפה', zipCode: '3424401' },
    floors: 8,
    totalApartments: 32,
    monthlyFee: 650,
    commonAreas: ['לובי', 'גינה', 'חדר ישיבות', 'חניון'],
    isActive: true,
  });

  const building3 = await Building.create({
    name: 'נווה צדק טאורס',
    address: { street: 'שבזי 40', city: 'תל אביב', zipCode: '6516301' },
    floors: 6,
    totalApartments: 24,
    monthlyFee: 1200,
    commonAreas: ['לובי', 'בריכה', 'חדר כושר', 'גג', 'חניון'],
    isActive: true,
  });

  console.log(`  ✅ Created 3 buildings`);

  // ============ CREATE USERS ============
  console.log('👥 Creating users...');
  const passwordHash = await bcrypt.hash('123456', SALT_ROUNDS);

  // Management Company Admin
  const adminUser = await User.create({
    email: 'admin@demo.co.il',
    passwordHash,
    role: 'management_company',
    firstName: 'אבי',
    lastName: 'כהן',
    phone: '050-1234567',
    isActive: true,
  });

  // Super Admin
  const superAdmin = await User.create({
    email: 'super@demo.co.il',
    passwordHash,
    role: 'super_admin',
    firstName: 'מנהל',
    lastName: 'ראשי',
    phone: '050-0000000',
    isActive: true,
  });

  // Committee member for building 1
  const committeeUser = await User.create({
    email: 'vaad@demo.co.il',
    passwordHash,
    role: 'committee',
    firstName: 'שרה',
    lastName: 'לוי',
    phone: '052-1111111',
    buildingId: building1._id,
    isActive: true,
  });

  // Maintenance worker
  const workerUser = await User.create({
    email: 'worker@demo.co.il',
    passwordHash,
    role: 'maintenance_worker',
    firstName: 'מוחמד',
    lastName: 'חסן',
    phone: '054-2222222',
    workerDetails: {
      specialization: 'אינסטלציה ושרברבות',
      assignedBuildings: [building1._id, building2._id],
    },
    isActive: true,
  });

  // Residents
  const resident1 = await User.create({
    email: 'dor@demo.co.il',
    passwordHash,
    role: 'resident',
    firstName: 'דור',
    lastName: 'ישראלי',
    phone: '053-3333333',
    buildingId: building1._id,
    isActive: true,
  });

  const resident2 = await User.create({
    email: 'yael@demo.co.il',
    passwordHash,
    role: 'resident',
    firstName: 'יעל',
    lastName: 'מזרחי',
    phone: '058-4444444',
    buildingId: building1._id,
    isActive: true,
  });

  const resident3 = await User.create({
    email: 'omer@demo.co.il',
    passwordHash,
    role: 'resident',
    firstName: 'עומר',
    lastName: 'דוד',
    phone: '055-5555555',
    buildingId: building2._id,
    isActive: true,
  });

  // Update committee members on building
  await Building.findByIdAndUpdate(building1._id, {
    $set: { committeeMembers: [committeeUser._id] },
  });

  console.log(`  ✅ Created 7 users`);

  // ============ CREATE APARTMENTS ============
  console.log('🏠 Creating apartments...');
  const apartments: any[] = [];

  // Building 1 apartments
  for (let floor = 1; floor <= 12; floor++) {
    for (let unit = 1; unit <= 4; unit++) {
      const aptNum = `${floor}0${unit}`;
      const apt = await Apartment.create({
        buildingId: building1._id,
        number: aptNum,
        floor,
        ownerName: floor <= 2 ? (unit === 1 ? 'דור ישראלי' : unit === 2 ? 'יעל מזרחי' : `דייר ${aptNum}`) : `דייר ${aptNum}`,
        ownerPhone: `05${floor}-${String(unit).repeat(7).slice(0, 7)}`,
        size: 80 + Math.floor(Math.random() * 60),
        rooms: 3 + Math.floor(Math.random() * 3),
        hasParking: Math.random() > 0.3,
        hasStorage: Math.random() > 0.5,
        isOccupied: Math.random() > 0.1,
        residents: floor === 1 && unit === 1 ? [resident1._id] : floor === 1 && unit === 2 ? [resident2._id] : [],
      });
      apartments.push(apt);
    }
  }

  // Building 2 apartments
  for (let floor = 1; floor <= 8; floor++) {
    for (let unit = 1; unit <= 4; unit++) {
      const aptNum = `${floor}0${unit}`;
      await Apartment.create({
        buildingId: building2._id,
        number: aptNum,
        floor,
        ownerName: floor === 1 && unit === 1 ? 'עומר דוד' : `דייר ${aptNum}`,
        ownerPhone: `05${floor}-${String(unit).repeat(7).slice(0, 7)}`,
        size: 70 + Math.floor(Math.random() * 50),
        rooms: 2 + Math.floor(Math.random() * 3),
        hasParking: Math.random() > 0.4,
        hasStorage: Math.random() > 0.6,
        isOccupied: Math.random() > 0.15,
        residents: floor === 1 && unit === 1 ? [resident3._id] : [],
      });
    }
  }

  // Link residents to apartments
  const apt1 = apartments[0]; // 101
  const apt2 = apartments[1]; // 102
  await User.findByIdAndUpdate(resident1._id, { apartmentId: apt1._id });
  await User.findByIdAndUpdate(resident2._id, { apartmentId: apt2._id });

  console.log(`  ✅ Created ${48 + 32} apartments`);

  // ============ CREATE SERVICE REQUESTS ============
  console.log('🔧 Creating service requests...');
  const serviceRequests = await ServiceRequest.create([
    {
      buildingId: building1._id,
      apartmentId: apt1._id,
      requestedBy: resident1._id,
      assignedTo: workerUser._id,
      category: 'plumbing',
      title: 'נזילה בברז המטבח',
      description: 'הברז במטבח מטפטף כבר שבוע. מדובר בברז המים החמים. נראה שהאטם שחוק.',
      priority: 'high',
      status: 'in_progress',
      statusHistory: [
        { status: 'new', changedBy: resident1._id, changedAt: new Date(Date.now() - 5 * 86400000), note: 'פנייה חדשה' },
        { status: 'in_progress', changedBy: adminUser._id, changedAt: new Date(Date.now() - 3 * 86400000), note: 'הועבר לטיפול שרברב' },
      ],
    },
    {
      buildingId: building1._id,
      requestedBy: committeeUser._id,
      category: 'elevator',
      title: 'תקלה במעלית B',
      description: 'המעלית עוצרת בין קומות, צריך טכנאי דחוף',
      priority: 'urgent',
      status: 'new',
      statusHistory: [
        { status: 'new', changedBy: committeeUser._id, changedAt: new Date(Date.now() - 1 * 86400000), note: 'תקלה חמורה' },
      ],
    },
    {
      buildingId: building1._id,
      apartmentId: apt2._id,
      requestedBy: resident2._id,
      category: 'electrical',
      title: 'קצר חשמלי בחדר מדרגות',
      description: 'האור בקומה 3 לא עובד. נראה שיש קצר.',
      priority: 'medium',
      status: 'completed',
      assignedTo: workerUser._id,
      resolution: 'הוחלף מפסק חשמלי. הבעיה נפתרה.',
      completedAt: new Date(Date.now() - 2 * 86400000),
      statusHistory: [
        { status: 'new', changedBy: resident2._id, changedAt: new Date(Date.now() - 7 * 86400000) },
        { status: 'in_progress', changedBy: adminUser._id, changedAt: new Date(Date.now() - 5 * 86400000) },
        { status: 'completed', changedBy: workerUser._id, changedAt: new Date(Date.now() - 2 * 86400000), note: 'הוחלף מפסק' },
      ],
    },
    {
      buildingId: building2._id,
      requestedBy: resident3._id,
      category: 'cleaning',
      title: 'ניקיון חדר מדרגות',
      description: 'חדר המדרגות מלוכלך מאוד, צריך ניקיון יסודי',
      priority: 'low',
      status: 'new',
      statusHistory: [
        { status: 'new', changedBy: resident3._id, changedAt: new Date(Date.now() - 1 * 86400000) },
      ],
    },
    {
      buildingId: building1._id,
      requestedBy: resident1._id,
      category: 'security',
      title: 'מנעול שער חניון שבור',
      description: 'המנעול האלקטרוני של שער החניון לא נפתח עם השלט',
      priority: 'high',
      status: 'on_hold',
      statusHistory: [
        { status: 'new', changedBy: resident1._id, changedAt: new Date(Date.now() - 10 * 86400000) },
        { status: 'on_hold', changedBy: adminUser._id, changedAt: new Date(Date.now() - 8 * 86400000), note: 'ממתין לחלק חילוף' },
      ],
    },
  ]);

  console.log(`  ✅ Created ${serviceRequests.length} service requests`);

  // ============ CREATE PAYMENTS ============
  console.log('💳 Creating payments...');
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthStr = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;

  await Payment.create([
    {
      buildingId: building1._id,
      apartmentId: apt1._id,
      userId: resident1._id,
      type: 'committee_fee',
      amount: 850,
      status: 'pending',
      dueDate: new Date(now.getFullYear(), now.getMonth(), 15),
      period: currentMonth,
      description: `ועד בית - ${currentMonth}`,
    },
    {
      buildingId: building1._id,
      apartmentId: apt1._id,
      userId: resident1._id,
      type: 'committee_fee',
      amount: 850,
      status: 'completed',
      dueDate: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 15),
      paidAt: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 10),
      period: lastMonthStr,
      description: `ועד בית - ${lastMonthStr}`,
    },
    {
      buildingId: building1._id,
      apartmentId: apt2._id,
      userId: resident2._id,
      type: 'committee_fee',
      amount: 850,
      status: 'pending',
      dueDate: new Date(now.getFullYear(), now.getMonth(), 15),
      period: currentMonth,
      description: `ועד בית - ${currentMonth}`,
    },
    {
      buildingId: building1._id,
      apartmentId: apt2._id,
      userId: resident2._id,
      type: 'committee_fee',
      amount: 850,
      status: 'completed',
      dueDate: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 15),
      paidAt: new Date(lastMonth.getFullYear(), lastMonth.getMonth(), 12),
      period: lastMonthStr,
      description: `ועד בית - ${lastMonthStr}`,
    },
    {
      buildingId: building1._id,
      apartmentId: apt1._id,
      userId: resident1._id,
      type: 'special_assessment',
      amount: 2500,
      status: 'pending',
      dueDate: new Date(now.getFullYear(), now.getMonth() + 1, 1),
      description: 'שיפוץ לובי - חלק 1',
    },
  ]);

  console.log(`  ✅ Created 5 payments`);

  // ============ CREATE NOTIFICATIONS ============
  console.log('🔔 Creating notifications...');
  await Notification.create([
    {
      userId: resident1._id,
      type: 'service_request',
      title: 'עדכון פנייה',
      body: 'הפנייה שלך "נזילה בברז המטבח" הועברה לטיפול',
      channels: ['in_app'],
      isRead: false,
    },
    {
      userId: resident1._id,
      type: 'payment',
      title: 'תזכורת תשלום',
      body: `תשלום ועד בית לחודש ${currentMonth} טרם שולם`,
      channels: ['in_app'],
      isRead: false,
    },
    {
      userId: resident1._id,
      type: 'committee_message',
      title: 'הודעה חדשה מוועד הבית',
      body: 'פורסמה הודעה חדשה: אסיפת דיירים שנתית',
      channels: ['in_app'],
      isRead: true,
      readAt: new Date(Date.now() - 86400000),
    },
    {
      userId: adminUser._id,
      type: 'service_request',
      title: 'פנייה חדשה דחופה',
      body: 'פנייה חדשה ברמת דחיפות גבוהה: תקלה במעלית B',
      channels: ['in_app'],
      isRead: false,
    },
    {
      userId: workerUser._id,
      type: 'service_request',
      title: 'פנייה הוקצתה אליך',
      body: 'הוקצתה לך פנייה חדשה: נזילה בברז המטבח',
      channels: ['in_app'],
      isRead: true,
      readAt: new Date(Date.now() - 3 * 86400000),
    },
  ]);

  console.log(`  ✅ Created 5 notifications`);

  // ============ CREATE COMMITTEE MESSAGES ============
  console.log('📋 Creating committee messages...');
  await CommitteeMessage.create([
    {
      buildingId: building1._id,
      authorId: committeeUser._id,
      title: 'אסיפת דיירים שנתית',
      body: 'שלום לכל הדיירים,\n\nאסיפת הדיירים השנתית תתקיים ביום חמישי הקרוב בשעה 20:00 בלובי הבניין.\n\nסדר היום:\n1. סקירת תקציב שנתי\n2. שיפוץ הלובי\n3. החלפת חברת ניקיון\n4. שונות\n\nנוכחותכם חשובה!\n\nבברכה,\nוועד הבית',
      category: 'announcement',
      isPinned: true,
      readBy: [resident1._id],
    },
    {
      buildingId: building1._id,
      authorId: committeeUser._id,
      title: 'עדכון: שיפוץ הלובי',
      body: 'שלום רב,\n\nלאחר הצבעה באסיפה האחרונה, אושר שיפוץ הלובי. העבודות יחלו בחודש הבא ויימשכו כ-3 שבועות.\n\nבמהלך העבודות, הכניסה תתבצע דרך הדלת הצדדית.\n\nעלות השיפוץ: ₪2,500 לדירה (ב-3 תשלומים)',
      category: 'maintenance',
      isPinned: false,
      readBy: [],
    },
    {
      buildingId: building1._id,
      authorId: adminUser._id,
      title: 'תקלת מים - עדכון',
      body: 'בעקבות תקלת המים שדווחה, השרברב ביקר והבעיה טופלה. מי שעדיין חווה בעיות, אנא פנו לוועד.',
      category: 'urgent',
      isPinned: false,
      readBy: [resident1._id, resident2._id],
    },
  ]);

  console.log(`  ✅ Created 3 committee messages`);

  // ============ CREATE ROOMS ============
  console.log('🚪 Creating rooms...');
  const room1 = await Room.create({
    buildingId: building1._id,
    name: 'חדר ישיבות',
    description: 'חדר ישיבות מאובזר עם מקרן ומסך',
    capacity: 20,
    floor: 0,
    amenities: ['מקרן', 'מסך', 'לוח מחיק', 'מזגן'],
    bookingFee: 0,
    maxBookingHours: 4,
    availableHours: { start: '08:00', end: '22:00' },
    availableDays: [0, 1, 2, 3, 4],
    requiresApproval: false,
    isActive: true,
  });

  const room2 = await Room.create({
    buildingId: building1._id,
    name: 'חדר כושר',
    description: 'חדר כושר עם מכשירים וחדר שינוי',
    capacity: 10,
    floor: -1,
    amenities: ['מכשירי כושר', 'מזגן', 'שירותים'],
    bookingFee: 0,
    maxBookingHours: 2,
    availableHours: { start: '06:00', end: '23:00' },
    availableDays: [0, 1, 2, 3, 4, 5, 6],
    requiresApproval: false,
    isActive: true,
  });

  await Room.create({
    buildingId: building1._id,
    name: 'גג משותף',
    description: 'גג עם נוף לים, מתאים לאירועים',
    capacity: 50,
    floor: 13,
    amenities: ['ברביקיו', 'שולחנות', 'כסאות', 'תאורה'],
    bookingFee: 200,
    maxBookingHours: 6,
    availableHours: { start: '10:00', end: '23:00' },
    availableDays: [4, 5, 6],
    requiresApproval: true,
    isActive: true,
  });

  console.log(`  ✅ Created 3 rooms`);

  // ============ CREATE ROOM BOOKINGS ============
  console.log('📅 Creating room bookings...');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);

  await RoomBooking.create([
    {
      roomId: room1._id,
      buildingId: building1._id,
      bookedBy: committeeUser._id,
      title: 'ישיבת ועד',
      date: tomorrow,
      startTime: '19:00',
      endTime: '21:00',
      status: 'approved',
    },
    {
      roomId: room2._id,
      buildingId: building1._id,
      bookedBy: resident1._id,
      title: 'אימון בוקר',
      date: tomorrow,
      startTime: '07:00',
      endTime: '08:30',
      status: 'approved',
    },
    {
      roomId: room1._id,
      buildingId: building1._id,
      bookedBy: resident2._id,
      title: 'מסיבת יום הולדת',
      date: nextWeek,
      startTime: '16:00',
      endTime: '20:00',
      status: 'pending',
    },
  ]);

  console.log(`  ✅ Created 3 room bookings`);

  // ============ DONE ============
  console.log('\n🎉 Seed completed successfully!\n');
  console.log('════════════════════════════════════════════');
  console.log('  📋 Demo Users (password for all: 123456)');
  console.log('════════════════════════════════════════════');
  console.log('  🔑 Company Code: demo');
  console.log('');
  console.log('  👔 Management: admin@demo.co.il');
  console.log('  🛡️  Super Admin: super@demo.co.il');
  console.log('  🏠 Committee:   vaad@demo.co.il');
  console.log('  🔧 Worker:      worker@demo.co.il');
  console.log('  👤 Resident 1:  dor@demo.co.il');
  console.log('  👤 Resident 2:  yael@demo.co.il');
  console.log('  👤 Resident 3:  omer@demo.co.il');
  console.log('════════════════════════════════════════════');
  console.log('');

  await mongoose.disconnect();
  process.exit(0);
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
