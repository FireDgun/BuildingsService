import { z } from 'zod';

// Auth
export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('אימייל לא תקין'),
    password: z.string().min(6, 'סיסמה חייבת להכיל לפחות 6 תווים'),
  }),
});

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email('אימייל לא תקין'),
    password: z.string().min(6, 'סיסמה חייבת להכיל לפחות 6 תווים'),
    firstName: z.string().min(1, 'שם פרטי נדרש'),
    lastName: z.string().min(1, 'שם משפחה נדרש'),
    phone: z.string().optional(),
    role: z.enum(['resident', 'committee', 'maintenance_worker', 'management_company']).optional(),
    buildingId: z.string().optional(),
    apartmentId: z.string().optional(),
  }),
});

// Buildings
export const createBuildingSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'שם הבניין נדרש'),
    address: z.object({
      street: z.string().min(1, 'רחוב נדרש'),
      city: z.string().min(1, 'עיר נדרשת'),
      zipCode: z.string().optional(),
    }),
    floors: z.number().int().positive('מספר קומות חייב להיות חיובי'),
    totalApartments: z.number().int().positive('מספר דירות חייב להיות חיובי'),
    monthlyFee: z.number().min(0).default(0),
    commonAreas: z.array(z.string()).optional(),
  }),
});

export const updateBuildingSchema = z.object({
  body: z.object({
    name: z.string().min(1).optional(),
    address: z.object({
      street: z.string().min(1),
      city: z.string().min(1),
      zipCode: z.string().optional(),
    }).optional(),
    floors: z.number().int().positive().optional(),
    totalApartments: z.number().int().positive().optional(),
    monthlyFee: z.number().min(0).optional(),
    commonAreas: z.array(z.string()).optional(),
  }),
});

// Apartments
export const createApartmentSchema = z.object({
  body: z.object({
    number: z.string().min(1, 'מספר דירה נדרש'),
    floor: z.number().int().min(0, 'קומה חייבת להיות 0 או יותר'),
    ownerName: z.string().optional(),
    ownerPhone: z.string().optional(),
    ownerEmail: z.string().email().optional().or(z.literal('')),
    size: z.number().positive().optional(),
    rooms: z.number().int().positive().optional(),
    hasParking: z.boolean().default(false),
    hasStorage: z.boolean().default(false),
    isOccupied: z.boolean().default(true),
    notes: z.string().optional(),
  }),
});

// Service Requests
export const createServiceRequestSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    apartmentId: z.string().optional(),
    category: z.enum(['plumbing', 'electrical', 'elevator', 'cleaning', 'structural', 'pest_control', 'gardening', 'security', 'other']),
    title: z.string().min(1, 'כותרת נדרשת'),
    description: z.string().min(1, 'תיאור נדרש'),
    location: z.string().optional(),
    priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
    images: z.array(z.string()).optional(),
  }),
});

export const updateServiceRequestStatusSchema = z.object({
  body: z.object({
    status: z.enum(['new', 'in_progress', 'completed', 'rejected', 'on_hold']),
    note: z.string().optional(),
  }),
});

// Payments
export const createPaymentProcessSchema = z.object({
  body: z.object({
    paymentId: z.string().min(1, 'מזהה תשלום נדרש'),
  }),
});

// Invoices
export const generateInvoiceSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    period: z.string().regex(/^\d{4}-\d{2}$/, 'פורמט תקופה: YYYY-MM'),
    dueDate: z.string().min(1, 'תאריך יעד נדרש'),
  }),
});

// Rooms
export const createRoomSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    name: z.string().min(1, 'שם החדר נדרש'),
    description: z.string().optional(),
    capacity: z.number().int().positive().optional(),
    floor: z.number().int().optional(),
    amenities: z.array(z.string()).optional(),
    bookingFee: z.number().min(0).default(0),
    maxBookingHours: z.number().int().positive().default(4),
    availableHours: z.object({
      start: z.string().default('08:00'),
      end: z.string().default('22:00'),
    }).optional(),
    availableDays: z.array(z.number().int().min(0).max(6)).optional(),
    requiresApproval: z.boolean().default(false),
  }),
});

// Room Bookings
export const createRoomBookingSchema = z.object({
  body: z.object({
    roomId: z.string().min(1, 'חדר נדרש'),
    title: z.string().min(1, 'כותרת האירוע נדרשת'),
    date: z.string().min(1, 'תאריך נדרש'),
    startTime: z.string().min(1, 'שעת התחלה נדרשת'),
    endTime: z.string().min(1, 'שעת סיום נדרשת'),
    notes: z.string().optional(),
  }),
});

// Committee Messages
export const createCommitteeMessageSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    title: z.string().min(1, 'כותרת נדרשת'),
    body: z.string().min(1, 'תוכן ההודעה נדרש'),
    category: z.enum(['announcement', 'maintenance', 'financial', 'general', 'urgent']).default('general'),
  }),
});

// Voting
export const createVotingSessionSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    title: z.string().min(1, 'כותרת נדרשת'),
    description: z.string().optional(),
    options: z.array(z.object({
      label: z.string().min(1),
      description: z.string().optional(),
    })).min(2, 'נדרשות לפחות 2 אפשרויות'),
    startDate: z.string().min(1, 'תאריך התחלה נדרש'),
    endDate: z.string().min(1, 'תאריך סיום נדרש'),
  }),
});

export const castVoteSchema = z.object({
  body: z.object({
    selectedOption: z.string().min(1, 'יש לבחור אפשרות'),
  }),
});

// Approvals
export const createApprovalSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    type: z.string().min(1, 'סוג האישור נדרש'),
    title: z.string().min(1, 'כותרת נדרשת'),
    description: z.string().optional(),
    frequency: z.enum(['monthly', 'quarterly', 'semi_annual', 'annual', 'one_time']),
    nextDueDate: z.string().min(1, 'תאריך יעד נדרש'),
    reminderDaysBefore: z.number().int().min(0).default(30),
  }),
});

// QR Codes
export const createQRCodeSchema = z.object({
  body: z.object({
    buildingId: z.string().min(1, 'בניין נדרש'),
    location: z.string().min(1, 'מיקום נדרש'),
    description: z.string().optional(),
  }),
});

export const recordQRScanSchema = z.object({
  body: z.object({
    code: z.string().min(1, 'קוד QR נדרש'),
    location: z.object({
      latitude: z.number(),
      longitude: z.number(),
    }).optional(),
    notes: z.string().optional(),
    scanType: z.enum(['check_in', 'check_out', 'inspection']).default('check_in'),
  }),
});

// User Profile
export const updateUserProfileSchema = z.object({
  body: z.object({
    firstName: z.string().min(1).optional(),
    lastName: z.string().min(1).optional(),
    phone: z.string().optional(),
    avatar: z.string().optional(),
  }),
});
