import jwt from 'jsonwebtoken';
import * as bcrypt from 'bcryptjs';
import { AppDataSource } from '../../data-source';
import { User } from '../entities/User';
import { isGmailAddress } from '../utils/emailValidation';

/**
 * Authentication Service
 * Handles user registration, login, password hashing, and JWT token generation
 */
export class AuthService {
  private userRepository = AppDataSource.getRepository(User);

  private getJwtSecret(): string {
    return process.env.JWT_SECRET || 'default-secret';
  }

  private getJwtExpire(): string {
    return process.env.JWT_EXPIRE || '7d';
  }

  private getPasswordResetSecret(): string {
    return `${this.getJwtSecret()}::password-reset`;
  }

  /**
   * Register a new user
   * @param email - User's email address
   * @param name - User's name
   * @param password - User's password (will be hashed)
   * @param role - User's role (default: 'user')
   * @returns Created user object (without password)
   */
  async register(email: string, name: string, password: string, role: 'user' | 'businessman' | 'admin' = 'user') {
    // Enforce Gmail requirement when registering as businessman
    if (role === 'businessman') {
      if (!isGmailAddress(email)) {
        throw new Error('Бизнесийн данс үүсгэхийн тулд Gmail хаяг шаардлагатай (ж: name@gmail.com).');
      }
    }

    // Check if user with this email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email },
    });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash the password using bcrypt (10 rounds of salting)
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create new user object
    const user = this.userRepository.create({
      email,
      name,
      password: hashedPassword,
      role,
    });

    // Save user to database
    await this.userRepository.save(user);

    // Generate JWT token for new user
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role } as any,
      this.getJwtSecret() as any,
      { expiresIn: this.getJwtExpire() } as any
    );

    // Return user without password and token for login persistence
    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  /**
   * Login user and generate JWT token
   * @param email - User's email address
   * @param password - User's password (will be compared with hashed password)
   * @returns Object with user info and JWT token
   */
  async login(email: string, password: string) {
    // Find user by email
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    // Compare provided password with stored hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      throw new Error('Invalid email or password');
    }

    // Generate JWT token that expires in 7 days
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role } as any,
      this.getJwtSecret() as any,
      { expiresIn: this.getJwtExpire() } as any
    );

    return {
      user: this.sanitizeUser(user),
      token,
    };
  }

  /**
   * Verify JWT token and extract user info
   * @param token - JWT token string
   * @returns Decoded token data with user id, email, and role
   */
  verifyToken(token: string) {
    try {
      const decoded = jwt.verify(token, this.getJwtSecret());
      return decoded as { id: string; email: string; role: 'user' | 'businessman' | 'admin' };
    } catch (error) {
      throw new Error('Invalid or expired token');
    }
  }

  async createPasswordResetToken(email: string) {
    const user = await this.userRepository.findOne({
      where: { email },
    });

    if (!user) {
      return { found: false as const };
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, purpose: 'password_reset' } as any,
      this.getPasswordResetSecret() as any,
      { expiresIn: '1h' } as any
    );

    return {
      found: true as const,
      resetToken: token,
      expiresInMinutes: 60,
    };
  }

  async resetPassword(resetToken: string, newPassword: string) {
    let decoded: { id?: string; email?: string; purpose?: string };

    try {
      decoded = jwt.verify(resetToken, this.getPasswordResetSecret()) as {
        id?: string;
        email?: string;
        purpose?: string;
      };
    } catch {
      throw new Error('Invalid or expired reset token');
    }

    if (decoded.purpose !== 'password_reset' || !decoded.id) {
      throw new Error('Invalid or expired reset token');
    }

    const user = await this.userRepository.findOne({
      where: { id: decoded.id },
    });

    if (!user) {
      throw new Error('User not found');
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await this.userRepository.save(user);

    return {
      user: this.sanitizeUser(user),
    };
  }

  /**
   * Remove sensitive information from user object
   * @param user - User object
   * @returns User object without password
   */
  private sanitizeUser(user: User) {
    const { password, ...sanitized } = user;
    return sanitized;
  }

  /**
   * Get user by ID (without password)
   * @param userId - User's UUID
   * @returns Sanitized user object
   */
  async getUserById(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['id', 'email', 'name', 'role', 'createdAt', 'updatedAt'],
    });

    if (!user) {
      throw new Error('User not found');
    }

    return this.sanitizeUser(user);
  }
}
