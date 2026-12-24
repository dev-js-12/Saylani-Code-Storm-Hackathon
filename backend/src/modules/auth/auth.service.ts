import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { Business } from '../../models/Business';
import { TankerProvider } from '../../models/TankerProvider';
import { TankerVehicle } from '../../models/TankerVehicle';
import { User } from '../../models/User';
import { UserRole } from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { slugify } from '../../utils/slug';
import { uploadImageBuffer } from '../../services/cloudinary.service';

const SALT_ROUNDS = 12;

export function signToken(user: { id: string; email: string; role: UserRole }) {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function publicUser(user: {
  id?: string;
  _id?: { toString(): string };
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatarUrl?: string;
  isActive: boolean;
  createdAt: Date;
}) {
  return {
    id: user.id ?? user._id?.toString() ?? '',
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone ?? null,
    avatarUrl: user.avatarUrl ?? null,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export async function registerCitizen(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) {
  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    phone: input.phone,
    role: UserRole.CITIZEN,
  });

  const token = signToken({ id: user.id, email: user.email, role: user.role });
  return { user: publicUser(user), token };
}

export async function loginUser(input: { email: string; password: string }) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const matches = await bcrypt.compare(input.password, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken({ id: user.id, email: user.email, role: user.role });
  return { user: publicUser(user), token };
}

export async function registerBusiness(
  input: {
    name: string;
    category: string;
    contactPerson: string;
    email: string;
    phone: string;
    website?: string;
    address: string;
    password: string;
  },
  logo?: Express.Multer.File
) {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await User.create({
    name: input.contactPerson,
    email: input.email,
    passwordHash,
    phone: input.phone,
    role: UserRole.BUSINESS,
  });
  let logoUrl: string | undefined;
  let logoPublicId: string | undefined;
  if (logo) {
    const uploaded = await uploadImageBuffer(logo.buffer, 'business-logos');
    logoUrl = uploaded.url;
    logoPublicId = uploaded.publicId;
  }
  await Business.create({
    userId: user._id,
    name: input.name,
    slug: `${slugify(input.name)}-${user.id.slice(-4)}`,
    logoUrl,
    logoPublicId,
    category: input.category,
    contactPerson: input.contactPerson,
    email: input.email,
    phone: input.phone,
    website: input.website,
    address: input.address,
  });
  const token = signToken({ id: user.id, email: user.email, role: user.role });
  return { user: publicUser(user), token };
}

export async function registerTankerProvider(
  input: {
    name: string;
    contactPerson: string;
    email: string;
    phone: string;
    password: string;
    address: string;
    registrationNumber: string;
    capacityGallons: number;
    driverName: string;
    driverPhone?: string;
    waterSource: string;
    serviceAreas: string[];
    ratePerDelivery: number;
  },
  files?: { vehicle?: Express.Multer.File; document?: Express.Multer.File }
) {
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new ApiError(409, 'An account with this email already exists');
  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await User.create({
    name: input.contactPerson,
    email: input.email,
    passwordHash,
    phone: input.phone,
    role: UserRole.TANKER_PROVIDER,
  });
  const documentUrls: string[] = [];
  if (files?.document) {
    documentUrls.push((await uploadImageBuffer(files.document.buffer, 'tanker-docs')).url);
  }
  const provider = await TankerProvider.create({
    userId: user._id,
    name: input.name,
    slug: `${slugify(input.name)}-${user.id.slice(-4)}`,
    contactPerson: input.contactPerson,
    email: input.email,
    phone: input.phone,
    address: input.address,
    waterSource: input.waterSource,
    serviceAreas: input.serviceAreas,
    ratePerDelivery: input.ratePerDelivery,
    documentUrls,
  });
  let imageUrl: string | undefined;
  if (files?.vehicle) {
    imageUrl = (await uploadImageBuffer(files.vehicle.buffer, 'tankers')).url;
  }
  await TankerVehicle.create({
    providerId: provider._id,
    registrationNumber: input.registrationNumber,
    capacityGallons: input.capacityGallons,
    driverName: input.driverName,
    driverPhone: input.driverPhone,
    imageUrl,
  });
  const token = signToken({ id: user.id, email: user.email, role: user.role });
  return { user: publicUser(user), token, verificationStatus: provider.verificationStatus };
}

export async function getCurrentUser(userId: string) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return publicUser(user);
}
