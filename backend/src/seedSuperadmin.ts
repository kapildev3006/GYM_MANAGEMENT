import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import User from './models/User.model';

dotenv.config();

const seedSuperadmin = async () => {
  try {
    const mongoUri = process.env.MONGO_URI?.trim();
    const email = process.env.SUPERADMIN_EMAIL?.trim();
    const password = process.env.SUPERADMIN_PASSWORD;
    const name = process.env.SUPERADMIN_NAME?.trim() || 'Super Admin';

    if (!mongoUri || !email || !password) {
      throw new Error(
        'MONGO_URI, SUPERADMIN_EMAIL, and SUPERADMIN_PASSWORD environment variables are required.'
      );
    }

    await mongoose.connect(mongoUri);
    console.log('MongoDB Connected');

    const user = await User.findOne({ email });

    if (user) {
      console.log('Superadmin already exists. Updating credentials from environment configuration.');
      const salt = await bcrypt.genSalt(10);
      user.password = await bcrypt.hash(password, salt);
      user.role = 'superadmin';
      user.isEmailVerified = true;
      user.set('settings.twoFactorEnabled', false);
      user.twoFactorMethod = 'none';
      await user.save();
    } else {
      console.log('Creating Superadmin...');
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await User.create({
        name,
        email,
        password: hashedPassword,
        authProvider: 'local',
        role: 'superadmin',
        isEmailVerified: true,
      });
    }

    console.log('Superadmin seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding superadmin:', error);
    process.exit(1);
  }
};

seedSuperadmin();
