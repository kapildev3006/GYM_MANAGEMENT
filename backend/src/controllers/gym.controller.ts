import { Response } from 'express';
import Gym from '../models/Gym.model';
import Plan from '../models/Plan.model';
import SubscriptionPayment from '../models/SubscriptionPayment.model';
import { AuthRequest } from '../middlewares/auth.middleware';

function computeSubscriptionCharge(
  rawPlan: string,
  billingCycle: string,
  isTrial: boolean
): { planLabel: string; amount: number } {
  const normalized = rawPlan.trim().toLowerCase();
  if (isTrial || normalized === 'trial' || normalized === 'free trial') {
    return { planLabel: 'Free Trial', amount: 0 };
  }

  let base = 49;
  let planLabel = rawPlan.trim().charAt(0).toUpperCase() + rawPlan.trim().slice(1);
  if (normalized.includes('enterprise')) {
    base = 199;
    planLabel = 'Enterprise';
  } else if (normalized.includes('pro')) {
    base = 99;
    planLabel = 'Pro';
  } else if (normalized.includes('elite')) {
    base = 149;
    planLabel = 'Elite';
  } else if (normalized.includes('basic') || normalized.includes('starter')) {
    base = 49;
    planLabel = 'Basic';
  }

  if (billingCycle === 'quarterly') {
    return { planLabel, amount: Math.round(base * 0.9) * 3 };
  }
  if (billingCycle === 'annually') {
    return { planLabel, amount: Math.round(base * 0.85) * 12 };
  }
  return { planLabel, amount: base };
}

export const setupGym = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, address, contactPhone } = req.body;
    let logo = '';

    if (req.file) {
      logo = req.file.path;
    }

    if (!name || !address || !contactPhone) {
      res.status(400).json({ message: 'Please provide name, address, and contact phone' });
      return;
    }

    // Check if user already has a gym setup
    const existingGym = await Gym.findOne({ ownerId: req.user._id });

    if (existingGym) {
      // Update existing gym
      existingGym.name = name;
      existingGym.address = address;
      existingGym.contactPhone = contactPhone;
      if (logo) {
        existingGym.logo = logo;
      }
      const updatedGym = await existingGym.save();
      res.status(200).json(updatedGym);
      return;
    }

    // Create new gym
    const gym = await Gym.create({
      ownerId: req.user._id,
      name,
      address,
      contactPhone,
      logo,
    });

    // Seed default inactive plans for the new gym owner
    const defaultPlans = [
      {
        gymId: gym._id,
        name: 'Basic Plan',
        price: 1500,
        duration: '1 Month',
        features: ['Gym Access', 'Locker Facility'],
        colorHex: '#3b82f6',
        currencySymbol: '₹',
        isActive: false
      },
      {
        gymId: gym._id,
        name: 'Pro Plan',
        price: 4000,
        discountPrice: 3500,
        duration: '3 Months',
        features: ['Gym Access', 'Locker Facility', 'Diet Plan'],
        colorHex: '#8b5cf6',
        currencySymbol: '₹',
        isActive: false
      },
      {
        gymId: gym._id,
        name: 'Elite Plan',
        price: 12000,
        discountPrice: 10000,
        duration: '12 Months',
        features: ['Gym Access', 'Locker Facility', 'Diet Plan', 'Personal Trainer (2 sessions/mo)'],
        colorHex: '#f59e0b',
        currencySymbol: '₹',
        isActive: false
      }
    ];

    await Plan.insertMany(defaultPlans);

    // --- Dispatch Notification for New Gym Signup ---
    try {
      const User = require('../models/User.model').default;
      const Notification = require('../models/Notification.model').default;
      const io = require('../services/socket').getIO();
      const superadmins = await User.find({ role: 'superadmin' });
      for (const admin of superadmins) {
        if (admin.settings && admin.settings.newGymSignups === true) {
          const notif = await Notification.create({
            userId: admin._id,
            title: 'New Gym Registered',
            message: `${gym.name} has registered on the platform.`,
            type: 'registration',
            route: `/gyms/${gym._id}`,
          });
          io.to('superadmin').emit('notification', notif);
        }
      }
    } catch (notifErr) {
      console.error('Error dispatching signup notification:', notifErr);
    }

    res.status(201).json(gym);
  } catch (error: any) {
    console.error('Setup Gym Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const subscribePlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { plan, isTrialActive, billingCycle, paymentMethod } = req.body;

    if (!plan) {
      res.status(400).json({ message: 'Please provide a plan' });
      return;
    }

    const gym = await Gym.findOne({ ownerId: req.user._id });
    if (!gym) {
      res.status(404).json({ message: 'Gym not found. Please complete gym setup first.' });
      return;
    }

    const normalizedPlan = String(plan).trim();
    const isTrial = Boolean(isTrialActive);
    const cycle = typeof billingCycle === 'string' && billingCycle ? billingCycle : 'monthly';
    const method =
      typeof paymentMethod === 'string' && paymentMethod.trim()
        ? paymentMethod.trim()
        : 'Credit Card';

    gym.subscriptionPlan = normalizedPlan;
    gym.trialActive = isTrial;

    // Add expiry based on billing cycle
    const expiryDate = new Date();
    let daysToAdd = isTrial ? 14 : 30;

    if (cycle === 'quarterly') {
      daysToAdd = 90;
    } else if (cycle === 'annually') {
      daysToAdd = 365;
    }

    expiryDate.setDate(expiryDate.getDate() + daysToAdd);
    gym.subscriptionExpiryDate = expiryDate;

    const updatedGym = await gym.save();

    // Record gym-owner subscription payment & notify superadmins for paid plans
    const { planLabel, amount } = computeSubscriptionCharge(normalizedPlan, cycle, isTrial);
    if (!isTrial && amount > 0) {
      try {
        await SubscriptionPayment.create({
          gymId: gym._id,
          ownerId: req.user._id,
          plan: planLabel,
          billingCycle: cycle,
          amount,
          currency: 'USD',
          paymentMethod: method,
          status: 'Completed',
          date: new Date(),
        });
      } catch (payErr) {
        console.error('Failed to log subscription payment:', payErr);
      }

      try {
        const User = require('../models/User.model').default;
        const Notification = require('../models/Notification.model').default;
        const io = require('../services/socket').getIO();
        const superadmins = await User.find({ role: 'superadmin' });
        for (const admin of superadmins) {
          if (!admin.settings || admin.settings.paymentReceived !== false) {
            const notif = await Notification.create({
              userId: admin._id,
              title: 'Subscription Payment',
              message: `${gym.name} purchased ${planLabel} plan ($${amount}).`,
              type: 'payment',
              route: `/gyms/${gym._id}`,
            });
            io.to('superadmin').emit('notification', notif);
          }
        }
      } catch (notifErr) {
        console.error('Error dispatching subscription payment notification:', notifErr);
      }
    }

    try {
      const io = require('../services/socket').getIO();
      io.to(gym._id.toString()).emit('subscription_updated', updatedGym);
    } catch (socketErr) {
      console.error('Socket emit error on subscribePlan:', socketErr);
    }

    res.status(200).json(updatedGym);
  } catch (error: any) {
    console.error('Subscribe Plan Error:', error);
    res.status(500).json({ message: error.message });
  }
};
