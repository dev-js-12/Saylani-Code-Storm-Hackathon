import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  password: z
    .string()
    .min(8)
    .max(72)
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[a-z]/, 'Password must contain a lowercase letter')
    .regex(/[0-9]/, 'Password must contain a number'),
  phone: z.string().trim().min(7).max(20).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),
  password: z.string().min(1),
});

const passwordSchema = z
  .string()
  .min(8)
  .max(72)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number');

export const registerBusinessSchema = z.object({
  name: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  contactPerson: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(7).max(20),
  website: z.string().trim().max(200).optional(),
  address: z.string().trim().min(5).max(240),
  password: passwordSchema,
});

export const registerTankerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  contactPerson: z.string().trim().min(2).max(80),
  email: z.string().trim().email().toLowerCase(),
  phone: z.string().trim().min(7).max(20),
  password: passwordSchema,
  address: z.string().trim().min(5).max(240),
  registrationNumber: z.string().trim().min(3).max(20),
  capacityGallons: z.coerce.number().int().min(100),
  driverName: z.string().trim().min(2).max(80),
  driverPhone: z.string().trim().min(7).max(20).optional(),
  waterSource: z.string().trim().min(3).max(240),
  serviceAreas: z.union([z.array(z.string()), z.string()]).transform((value) =>
    Array.isArray(value) ? value : value.split(',').map((item) => item.trim()).filter(Boolean)
  ),
  ratePerDelivery: z.coerce.number().min(0),
});
