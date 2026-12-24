import bcrypt from 'bcrypt';
import { User } from '../../models/User';
import { UserRole } from '../../types/enums';
import { ApiError } from '../../utils/ApiError';
import { paginationMeta } from '../../utils/apiResponse';
import { publicUser } from '../auth/auth.service';

export async function createStaffAccount(input: {
  name: string;
  email: string;
  password: string;
  phone?: string;
  role: UserRole;
}) {
  if (input.role !== UserRole.ADMIN && input.role !== UserRole.FIELD_WORKER) {
    throw new ApiError(400, 'Staff accounts can only be created for administrators or field workers');
  }

  const existing = await User.findOne({ email: input.email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash,
    phone: input.phone,
    role: input.role,
  });

  return publicUser(user);
}

export async function listUsers(query: { role?: UserRole; page: number; limit: number }) {
  const filter = query.role ? { role: query.role } : {};
  const skip = (query.page - 1) * query.limit;
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(query.limit),
    User.countDocuments(filter),
  ]);

  return {
    items: items.map((user) => publicUser(user)),
    meta: paginationMeta(query.page, query.limit, total),
  };
}

export async function listFieldWorkers() {
  const workers = await User.find({ role: UserRole.FIELD_WORKER, isActive: true }).sort({ name: 1 });
  return workers.map((user) => publicUser(user));
}
