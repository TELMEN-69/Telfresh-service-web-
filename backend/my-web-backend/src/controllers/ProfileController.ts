import { Request, Response } from 'express';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { uploadImageToCloudinary } from '../utils/cloudinaryUpload';

type UpdateProfileBody = {
  name?: string;
  phone?: string;
  avatar?: string;
};

export class ProfileController {
  async getProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const userRepository = AppDataSource.getRepository(User);
      const user = await userRepository.findOne({
        where: { id: userId },
        select: ['id', 'email', 'name', 'phone', 'avatar', 'role', 'isActive', 'createdAt', 'updatedAt'],
      });

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      return res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error: any) {
      return res.status(500).json({
        success: false,
        message: error?.message || 'Failed to load profile',
      });
    }
  }

  async updateProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id as string | undefined;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const body = req.body as UpdateProfileBody;

      const userRepository = AppDataSource.getRepository(User);

      const user = await userRepository.findOne({
        where: { id: userId },
        select: ['id', 'email', 'name', 'phone', 'avatar', 'role', 'createdAt', 'updatedAt', 'password'],
      });

      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      if (typeof body.name === 'string') {
        user.name = body.name;
      }

      if (typeof body.phone === 'string') {
        user.phone = body.phone;
      }

      if (typeof body.avatar === 'string') {
        const avatarInput = body.avatar.trim();

        if (avatarInput.length > 0) {
          // If it's a data URL, upload it to Cloudinary. If it's already a Cloudinary URL, keep it as-is.
          const avatarUrl = await uploadImageToCloudinary(avatarInput, {
            folder: 'avatars',
            optimize: true,
            maxWidth: 600,
          });

          user.avatar = avatarUrl;
        } else {
          user.avatar = null as any;
        }
      }

      // Save without exposing password
      await userRepository.save(user);

      const updated = await userRepository.findOne({
        where: { id: userId },
        select: ['id', 'email', 'name', 'phone', 'avatar', 'role', 'createdAt', 'updatedAt'],
      });

      if (!updated) {
        return res.status(500).json({ success: false, message: 'Failed to load updated user' });
      }

      return res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: { user: updated },
      });
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        message: error?.message || 'Failed to update profile',
      });
    }
  }
}
