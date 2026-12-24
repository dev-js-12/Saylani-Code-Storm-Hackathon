import bcrypt from 'bcrypt';
import { User } from '../../models/User';
import { uploadImageBuffer } from '../../services/cloudinary.service';
import { ApiError } from '../../utils/ApiError';
import { publicUser } from '../auth/auth.service';

export async function updateProfile(
  userId: string,
  input: { name?: string; phone?: string },
  avatar?: Express.Multer.File
) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  if (input.name) user.name = input.name;
  if (input.phone !== undefined) user.phone = input.phone;
  if (avatar) {
    const uploaded = await uploadImageBuffer(avatar.buffer, 'avatars');
    user.avatarUrl = uploaded.url;
  }
  await user.save();
  return publicUser(user);
}

export async function changePassword(userId: string, input: { currentPassword: string; newPassword: string }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new ApiError(404, 'User not found');
  const matches = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!matches) throw new ApiError(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  await user.save();
  return { updated: true };
}
