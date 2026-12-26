import { Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { AuthRequest } from '../middlewares/auth.middleware';
import Gym from '../models/Gym.model';
import User from '../models/User.model';
import Member from '../models/Member.model';
import Trainer from '../models/Trainer.model';
import Staff from '../models/Staff.model';
import SuspensionMessage from '../models/SuspensionMessage.model';
import SubscriptionPayment from '../models/SubscriptionPayment.model';
import Broadcast from '../models/Broadcast.model';
import Notification from '../models/Notification.model';
import { sendSuspensionEmail, sendReactivationEmail } from '../utils/email';
import { getIO } from '../services/socket';

const PLAN_LABEL_MAP: Record<string, string> = {
  basic: 'Basic',
  pro: 'Pro',
  enterprise: 'Enterprise',
  trial: 'Free Trial',
  'free trial': 'Free Trial',
};

function formatPlanLabel(rawPlan?: string | null, trialActive?: boolean): string {
  const cleaned = (rawPlan || '').trim();
  if (!cleaned) {
    return trialActive ? 'Free Trial' : 'Free Trial';
  }
  const normalized = cleaned.toLowerCase();
  if (PLAN_LABEL_MAP[normalized]) {
    return PLAN_LABEL_MAP[normalized];
  }
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

function resolveGymStatus(
  gym: { trialActive?: boolean; subscriptionPlan?: string | null },
  owner?: { status?: string } | null
): 'Active' | 'Pending' | 'Suspended' | 'Trial' {
  if (owner?.status === 'suspended') {
    return 'Suspended';
  }
  if (gym.trialActive) {
    return 'Trial';
  }
  if (gym.subscriptionPlan && gym.subscriptionPlan.toLowerCase() !== 'trial') {
    return 'Active';
  }
  return 'Pending';
}

interface PlatformSubscriptionFee {
  shortId: string;
  gymId: string;
  gymName: string;
  ownerName: string;
  ownerEmail: string;
  plan: string;
  billingCycle: string;
  amount: number;
  paymentMethod: string;
  status: string;
  date: Date;
}

async function fetchPlatformSubscriptionFees(preloadedGyms?: any[]): Promise<PlatformSubscriptionFee[]> {
  const [subPayments, gyms] = await Promise.all([
    SubscriptionPayment.find()
      .sort({ date: -1 })
      .populate('gymId', 'name subscriptionPlan')
      .populate('ownerId', 'name email status')
      .lean(),
    preloadedGyms
      ? Promise.resolve(preloadedGyms)
      : Gym.find()
          .sort({ updatedAt: -1 })
          .populate('ownerId', 'name email status')
          .lean(),
  ]);

  const recordedGymIds = new Set<string>();
  const rows: PlatformSubscriptionFee[] = subPayments.map((sp: any) => {
    const gymId = (sp.gymId as any)?._id?.toString() || String(sp.gymId || '');
    if (gymId) recordedGymIds.add(gymId);
    const owner = sp.ownerId as any;
    const planLabel = formatPlanLabel(sp.plan || (sp.gymId as any)?.subscriptionPlan, false);
    return {
      shortId: `PAY-${sp._id.toString().slice(-6).toUpperCase()}`,
      gymId,
      gymName: (sp.gymId as any)?.name || 'Unknown Gym',
      ownerName: owner?.name || 'Gym Owner',
      ownerEmail: owner?.email || '',
      plan: planLabel,
      billingCycle: sp.billingCycle || 'monthly',
      amount: Number(sp.amount || 0),
      paymentMethod: sp.paymentMethod || 'Credit Card',
      status: sp.status || 'Completed',
      date: new Date(sp.date || sp.createdAt || Date.now()),
    };
  });

  // Backfill active paid gyms created/upgraded before SubscriptionPayment logging existed
  gyms.forEach((g: any) => {
    const gymId = g._id?.toString() || '';
    if (!gymId || recordedGymIds.has(gymId)) return;
    const amount = resolvePlanPrice(g.subscriptionPlan, g.trialActive);
    if (amount <= 0) return;

    const owner = g.ownerId as any;
    rows.push({
      shortId: `PAY-${gymId.slice(-6).toUpperCase()}`,
      gymId,
      gymName: g.name || 'Unknown Gym',
      ownerName: owner?.name || 'Gym Owner',
      ownerEmail: owner?.email || '',
      plan: formatPlanLabel(g.subscriptionPlan, g.trialActive),
      billingCycle: 'monthly',
      amount,
      paymentMethod: 'Credit Card',
      status: 'Completed',
      date: new Date(g.updatedAt || g.createdAt || Date.now()),
    });
  });

  rows.sort((a, b) => b.date.getTime() - a.date.getTime());
  return rows;
}

// Utility to check superadmin role
const checkSuperadmin = (req: AuthRequest, res: Response) => {
  if (req.user?.role !== 'superadmin') {
    res.status(403).json({ message: 'Forbidden. Superadmin only.' });
    return false;
  }
  return true;
};

export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    const totalGyms = await Gym.countDocuments();
    const trialGyms = await Gym.countDocuments({ trialActive: true });
    
    // Gyms with active subscription (not in trial, and plan exists)
    const activeGyms = await Gym.countDocuments({ 
      trialActive: false, 
      subscriptionPlan: { $exists: true, $ne: null } 
    });

    const pendingGyms = await Gym.countDocuments({ 
      trialActive: false, 
      $or: [ { subscriptionPlan: null }, { subscriptionPlan: { $exists: false } } ] 
    });
    
    // We can count suspended users who are gym owners
    const suspendedUsers = await User.countDocuments({ role: 'gym_owner', status: 'suspended' });

    const totalUsers = await User.countDocuments();

    // Fetch recent 5 gyms for the list
    const recentGymDocs = await Gym.find().sort({ createdAt: -1 }).limit(5).populate('ownerId', 'name email status');
    const recentGyms = recentGymDocs.map(g => {
      const owner = g.ownerId as any;
      return {
        id: g._id.toString(),
        name: owner?.name || g.name,
        plan: formatPlanLabel(g.subscriptionPlan, g.trialActive),
        status: resolveGymStatus(g, owner),
        date: g.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };
    });

    // Fetch gym-owner subscription payments (recent invoices + MRR + activity feed)
    const allGymsWithOwners = await Gym.find().sort({ updatedAt: -1 }).populate('ownerId', 'name email status').lean();
    const platformPayments = await fetchPlatformSubscriptionFees(allGymsWithOwners);

    const recentInvoices = platformPayments.slice(0, 5).map((p) => ({
      id: p.shortId,
      gymName: p.gymName,
      ownerName: p.ownerName,
      amount: p.amount,
      status: p.status,
    }));

    // Generate Activity Feed strictly from gym owner signups and subscription plan purchases
    const activities: Array<{
      title: string;
      desc: string;
      time: Date;
      type: string;
      gymId: string | null;
    }> = [];

    for (const g of recentGymDocs) {
      activities.push({
        title: 'New gym added',
        desc: `${(g.ownerId as any)?.name || g.name} registered a gym`,
        time: g.createdAt,
        type: 'gym',
        gymId: g._id.toString(),
      });
    }
    for (const p of platformPayments.slice(0, 10)) {
      activities.push({
        title: 'Plan purchased',
        desc: `${p.ownerName} (${p.gymName}) purchased ${p.plan} ($${p.amount})`,
        time: p.date,
        type: 'payment',
        gymId: p.gymId || null,
      });
    }
    
    // Sort descending and format time
    activities.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    const formattedActivities = activities.slice(0, 5).map(a => {
      const diffMs = Math.max(0, Date.now() - new Date(a.time).getTime());
      const diffMins = Math.floor(diffMs / 60000);
      const diffHrs = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHrs / 24);
      let timeStr = diffMins <= 0 ? 'Just now' : `${diffMins}m ago`;
      if (diffDays > 0) timeStr = `${diffDays}d ago`;
      else if (diffHrs > 0) timeStr = `${diffHrs}h ago`;
      
      return {
        title: a.title,
        desc: a.desc,
        time: timeStr,
        type: a.type,
        gymId: a.gymId ?? null
      };
    });

    // Calculate monthly recurring revenue from active paid gyms
    const mrr = allGymsWithOwners.reduce(
      (sum, g: any) => sum + resolvePlanPrice(g.subscriptionPlan, g.trialActive),
      0
    );

    // Calculate plan distribution and signups
    const gymDocs = await Gym.find({}, 'subscriptionPlan createdAt').lean();
    const planDistribution = { basic: 0, pro: 0, enterprise: 0 };
    const signups = [0, 0, 0, 0, 0, 0]; // Last 6 weeks

    const now = Date.now();
    gymDocs.forEach(g => {
      const plan = (g.subscriptionPlan || 'basic').toLowerCase();
      if (plan.includes('pro')) planDistribution.pro++;
      else if (plan.includes('enterprise')) planDistribution.enterprise++;
      else planDistribution.basic++;

      const diffWeeks = Math.floor((now - new Date(g.createdAt).getTime()) / (7 * 24 * 60 * 60 * 1000));
      if (diffWeeks >= 0 && diffWeeks < 6) {
        signups[5 - diffWeeks] = (signups[5 - diffWeeks] || 0) + 1; // 5 is current week
      }
    });

    res.status(200).json({
      totalGyms,
      activeGyms,
      totalUsers,
      mrr,
      revenueTrend: [
        { month: 'Jan', revenue: mrr * 0.5 },
        { month: 'Feb', revenue: mrr * 0.7 },
        { month: 'Mar', revenue: mrr * 0.8 },
        { month: 'Apr', revenue: mrr * 0.9 },
        { month: 'May', revenue: mrr * 0.95 },
        { month: 'Jun', revenue: mrr },
      ],
      gymStatus: {
        active: activeGyms,
        trial: trialGyms,
        suspended: suspendedUsers,
        pending: pendingGyms
      },
      recentGyms,
      recentInvoices,
      activities: formattedActivities,
      planDistribution,
      signups,
      platformHealth: {
        uptime: 99.9,
        warnings: 0,
        errors: 0
      },
      // Provide zeroes/defaults for missing features so UI can display them dynamically
      costs: 0,
      profit: mrr,
      renewals: 0,
    });
  } catch (error: any) {
    console.error('Superadmin Dashboard Stats Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getAllGyms = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    const [gyms, subRevenueAgg] = await Promise.all([
      Gym.find()
        .sort({ createdAt: -1 })
        .populate('ownerId', 'name email phone createdAt status profileImage'),
      SubscriptionPayment.aggregate([
        { $match: { status: { $in: ['Completed', 'Success', 'Paid'] } } },
        { $group: { _id: '$gymId', total: { $sum: '$amount' } } },
      ]),
    ]);

    const revenueMap = new Map<string, number>(
      subRevenueAgg.map((row: any) => [String(row._id), Number(row.total || 0)])
    );

    const formattedGyms = await Promise.all(gyms.map(async (gym: any) => {
      const owner = gym.ownerId;
      
      const activeMembersCount = await Member.countDocuments({ 
        gymId: gym._id, 
        status: 'Active' 
      });

      const recordedRev = revenueMap.get(gym._id.toString()) || 0;
      const totalRevenue = recordedRev > 0 ? recordedRev : resolvePlanPrice(gym.subscriptionPlan, gym.trialActive);

      return {
        id: gym._id,
        initials: (gym.name || 'G').trim().substring(0, 2).toUpperCase() || 'G',
        gymName: gym.name,
        location: gym.address || 'Unknown',
        ownerName: owner?.name || 'Unknown',
        email: owner?.email || 'No email',
        phone: owner?.phone || gym.contactPhone || 'No phone',
        imageUrl: owner?.profileImage || gym.logo || '',
        userStatus: owner?.status || 'active',
        plan: formatPlanLabel(gym.subscriptionPlan, gym.trialActive),
        status: resolveGymStatus(gym, owner),
        activeMembers: activeMembersCount,
        revenue: `$${totalRevenue.toLocaleString('en-US')}`,
        registeredAt: owner?.createdAt || gym.createdAt,
      };
    }));

    res.status(200).json(formattedGyms);
  } catch (error: any) {
    console.error('Superadmin Get All Gyms Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const createGymOwner = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    const { gymName, ownerName, location, email, phone, plan, status } = req.body as {
      gymName?: string;
      ownerName?: string;
      location?: string;
      email?: string;
      phone?: string;
      plan?: string;
      status?: string;
    };

    const cleanGymName = (gymName || '').trim();
    const cleanOwnerName = (ownerName || '').trim();
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanLocation = (location || '').trim() || 'Unknown';
    const cleanPhone = (phone || '').trim() || 'N/A';

    if (!cleanGymName || !cleanOwnerName || !cleanEmail) {
      res.status(400).json({ message: 'Gym name, owner name, and email are required.' });
      return;
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      res.status(409).json({ message: 'A user with this email already exists.' });
      return;
    }

    const normalizedPlan = (plan || 'Basic').trim().toLowerCase();
    const isTrial = normalizedPlan === 'trial' || normalizedPlan === 'free trial';
    const normalizedStatus = (status || 'Pending').trim().toLowerCase();
    const userStatus: 'active' | 'suspended' =
      normalizedStatus === 'suspended' ? 'suspended' : 'active';

    const tempPassword = Math.random().toString(36).slice(-10) + 'A1!';
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(tempPassword, salt);

    const newUser = await User.create({
      name: cleanOwnerName,
      email: cleanEmail,
      password: hashedPassword,
      authProvider: 'local',
      role: 'gym_owner',
      isEmailVerified: true,
      status: userStatus,
      ...(cleanPhone !== 'N/A' ? { phone: cleanPhone } : {}),
      ...(userStatus === 'suspended'
        ? { suspensionId: 'SUSP-' + Math.random().toString(36).substring(2, 8).toUpperCase() }
        : {}),
    });

    const newGym = await Gym.create({
      ownerId: newUser._id,
      name: cleanGymName,
      address: cleanLocation,
      contactPhone: cleanPhone,
      subscriptionPlan: normalizedStatus === 'pending' ? '' : normalizedPlan,
      trialActive: isTrial,
    });

    res.status(201).json({
      id: newGym._id,
      initials: cleanGymName.substring(0, 2).toUpperCase() || 'G',
      gymName: newGym.name,
      location: newGym.address,
      ownerName: newUser.name,
      email: newUser.email,
      phone: newUser.phone || newGym.contactPhone || 'No phone',
      imageUrl: '',
      userStatus: newUser.status,
      plan: formatPlanLabel(newGym.subscriptionPlan, newGym.trialActive),
      status: resolveGymStatus(newGym, newUser),
      activeMembers: 0,
      revenue: '$0',
      registeredAt: newGym.createdAt,
    });
  } catch (error: any) {
    console.error('Superadmin Create Gym Owner Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getGymDetails = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id as string)) {
      res.status(400).json({ message: 'Invalid Gym ID' });
      return;
    }

    const gym = await Gym.findById(id).populate('ownerId', 'name email phone createdAt status profileImage');
    if (!gym) {
      res.status(404).json({ message: 'Gym not found' });
      return;
    }

    const owner = gym.ownerId as any;
    
    // Fetch related data
    const objectId = new mongoose.Types.ObjectId(id as string);
    const [members, trainers, staff, subPayments] = await Promise.all([
      Member.find({ gymId: objectId }).select('name membershipPlan status joinDate expiryDate email createdAt imageUrl').lean(),
      Trainer.find({ gymId: objectId }).select('name specialization email status createdAt imageUrl').lean(),
      Staff.find({ gymId: objectId }).select('name role email status createdAt imageUrl').lean(),
      SubscriptionPayment.find({ gymId: objectId }).sort({ date: -1 }).lean(),
    ]);

    const recordedRevenue = subPayments
      .filter((p: any) => ['Completed', 'Success', 'Paid'].includes(p.status))
      .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
    const completedRevenue =
      recordedRevenue > 0 ? recordedRevenue : resolvePlanPrice(gym.subscriptionPlan, gym.trialActive);

    // Aggregate recent activity
    const recentActivity = [];
    
    // Add gym creation
    recentActivity.push({
      id: 'gym_created',
      title: 'Account created',
      date: gym.createdAt || owner?.createdAt || new Date(),
      icon: 'userPlus'
    });

    // Add subscription payments (or fallback from current paid plan)
    if (subPayments.length > 0) {
      subPayments.slice(0, 5).forEach((p: any) => {
        recentActivity.push({
          id: `sub_${p._id}`,
          title: `Purchased ${p.plan} plan ($${p.amount})`,
          date: p.date || p.createdAt,
          icon: 'creditCard'
        });
      });
    } else {
      const planPrice = resolvePlanPrice(gym.subscriptionPlan, gym.trialActive);
      if (planPrice > 0) {
        recentActivity.push({
          id: `sub_active_${gym._id}`,
          title: `Active ${formatPlanLabel(gym.subscriptionPlan, gym.trialActive)} plan ($${planPrice})`,
          date: gym.updatedAt || gym.createdAt,
          icon: 'creditCard'
        });
      }
    }

    // Add recent members (last 5)
    const recentMembers = [...members].sort((a: any, b: any) => 
      new Date(b.joinDate || b.createdAt || 0).getTime() - new Date(a.joinDate || a.createdAt || 0).getTime()
    ).slice(0, 5);
    
    recentMembers.forEach((m: any) => {
      recentActivity.push({
        id: `member_${m._id}`,
        title: `Added new member: ${m.name}`,
        date: m.joinDate || m.createdAt,
        icon: 'users'
      });
    });

    // Sort all activities by date descending
    recentActivity.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());


    res.status(200).json({
      id: gym._id,
      gymName: gym.name,
      location: gym.address,
      ownerName: owner?.name || 'Unknown',
      email: owner?.email || 'No email',
      phone: owner?.phone || gym.contactPhone || 'No phone',
      imageUrl: owner?.profileImage || gym.logo || '',
      userStatus: owner?.status || 'active',
      plan: formatPlanLabel(gym.subscriptionPlan, gym.trialActive),
      status: resolveGymStatus(gym, owner),
      registeredAt: owner?.createdAt || gym.createdAt,
      stats: {
        totalMembers: members.length,
        monthlyRevenue: `$${completedRevenue.toLocaleString('en-US')}`,
        growth: '+0%',
      },
      members: members.map(m => ({
        id: m._id,
        name: m.name,
        plan: m.membershipPlan || 'Basic',
        date: m.joinDate ? new Date(m.joinDate).toLocaleDateString() : 'Unknown',
        status: m.status || 'Active',
        imageUrl: m.imageUrl
      })),
      trainers: trainers.map(t => ({
        id: t._id,
        name: t.name,
        role: t.specialization || 'Trainer',
        email: t.email || 'N/A',
        status: (t as any).status || 'Active',
        imageUrl: t.imageUrl
      })),
      staff: staff.map(s => ({
        id: s._id,
        name: s.name,
        role: s.role || 'Staff',
        email: s.email || 'N/A',
        status: (s as any).status || 'Active',
        imageUrl: s.imageUrl
      })),
      recentActivity: recentActivity.slice(0, 10).map(a => ({
        ...a,
        date: new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      }))
    });
  } catch (error: any) {
    console.error('Superadmin Get Gym Details Error:', error);
    res.status(500).json({ message: error.message });
  }
};

function resolvePlanPrice(rawPlan?: string | null, trialActive?: boolean): number {
  const normalized = (rawPlan || '').trim().toLowerCase();
  if (trialActive || !normalized || normalized === 'trial' || normalized === 'free trial') {
    return 0;
  }
  if (normalized.includes('enterprise')) return 199;
  if (normalized.includes('pro')) return 99;
  if (normalized.includes('elite')) return 149;
  return 49;
}

export const getFinanceStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    const formatDate = (value: Date | string) =>
      new Date(value).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

    const gyms = await Gym.find()
      .sort({ updatedAt: -1 })
      .populate('ownerId', 'name email status')
      .lean();
    const platformPayments = await fetchPlatformSubscriptionFees(gyms);

    const recentPayments = platformPayments.map((p) => ({
      id: p.shortId,
      gymName: p.gymName,
      ownerName: p.ownerName,
      plan: p.plan,
      amount: p.amount,
      date: formatDate(p.date),
      status: p.status,
      paymentMethod: p.paymentMethod,
    }));

    const now = Date.now();
    const invoices = gyms.map((g: any) => {
      const owner = g.ownerId as any;
      const issueRaw = new Date(g.updatedAt || g.createdAt || now);
      const dueRaw = g.subscriptionExpiryDate
        ? new Date(g.subscriptionExpiryDate)
        : new Date(issueRaw.getTime() + 30 * 24 * 60 * 60 * 1000);
      const planLabel = formatPlanLabel(g.subscriptionPlan, g.trialActive);
      const amount = resolvePlanPrice(g.subscriptionPlan, g.trialActive);

      let invoiceStatus = 'Paid';
      if (owner?.status === 'suspended' || (g.subscriptionExpiryDate && dueRaw.getTime() < now && !g.trialActive)) {
        invoiceStatus = 'Overdue';
      } else if (g.trialActive || !g.subscriptionPlan || g.subscriptionPlan.toLowerCase() === 'trial') {
        invoiceStatus = 'Pending';
      }

      return {
        id: `INV-${g._id.toString().slice(-6).toUpperCase()}`,
        gymName: g.name,
        ownerName: owner?.name || 'Gym Owner',
        ownerEmail: owner?.email || '',
        plan: planLabel,
        amount,
        issueDate: formatDate(issueRaw),
        dueDate: formatDate(dueRaw),
        status: invoiceStatus,
      };
    });

    const ledgerItems: Array<{
      sortTime: number;
      id: string;
      gymName: string;
      amount: number;
      date: string;
      paymentMethod: string;
      type: string;
      status: string;
    }> = [];

    platformPayments.forEach((p) => {
      const trxStatus =
        p.status === 'Completed' || p.status === 'Paid' || p.status === 'Success'
          ? 'Success'
          : p.status === 'Pending'
            ? 'Pending'
            : 'Failed';
      ledgerItems.push({
        sortTime: p.date.getTime(),
        id: p.shortId.replace(/^PAY-/, 'SUB-'),
        gymName: p.gymName,
        amount: p.amount,
        date: formatDate(p.date),
        paymentMethod: p.paymentMethod,
        type: p.status === 'Refunded' ? 'Refund' : 'Subscription',
        status: trxStatus,
      });
    });

    gyms.forEach((g: any) => {
      if (!g.trialActive) return;
      const rawDate = new Date(g.updatedAt || g.createdAt || now);
      ledgerItems.push({
        sortTime: rawDate.getTime(),
        id: `TRL-${g._id.toString().slice(-6).toUpperCase()}`,
        gymName: g.name,
        amount: 0,
        date: formatDate(rawDate),
        paymentMethod: 'Free Trial',
        type: 'Trial Activation',
        status: 'Success',
      });
    });

    ledgerItems.sort((a, b) => b.sortTime - a.sortTime);

    res.status(200).json({
      recentPayments,
      invoices,
      transactions: ledgerItems.slice(0, 100).map(({ sortTime: _ignore, ...rest }) => rest),
    });
  } catch (error: any) {
    console.error('Superadmin Get Finance Stats Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getPersonDetails = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const roleParam = decodeURIComponent(String(req.params.role || '')).trim().toLowerCase();
    const idParam = String(req.params.id || '').trim();

    if (!mongoose.Types.ObjectId.isValid(idParam)) {
      res.status(400).json({ message: 'Invalid person ID' });
      return;
    }

    let person: any = null;
    const objectId = new mongoose.Types.ObjectId(idParam);

    if (roleParam === 'member') {
      person = await Member.findById(objectId).lean();
    } else if (roleParam === 'trainer') {
      person = await Trainer.findById(objectId).lean();
    } else {
      person = await Staff.findById(objectId).lean();
    }

    if (!person) {
      res.status(404).json({ message: 'Person not found' });
      return;
    }

    res.status(200).json(person);
  } catch (error: any) {
    console.error('Superadmin Get Person Details Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const suspendGymOwner = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id as string)) {
      res.status(400).json({ message: 'Invalid Gym ID' });
      return;
    }

    const gym = await Gym.findById(id).populate('ownerId');
    if (!gym) {
      res.status(404).json({ message: 'Gym not found' });
      return;
    }

    const owner = gym.ownerId as any;
    if (!owner) {
      res.status(404).json({ message: 'Gym owner not found' });
      return;
    }

    const user = await User.findById(owner._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : undefined;
    user.status = 'suspended';
    if (!user.suspensionId) {
      user.suspensionId = 'SUSP-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    }
    await user.save();

    let emailSent = false;
    if (user.email) {
      try {
        await sendSuspensionEmail(user.email, user.name, user.suspensionId, gym.name, reason);
        emailSent = true;
      } catch (emailErr) {
        console.error('Suspension email send error (non-fatal):', emailErr);
      }
    }

    try {
      const io = getIO();
      io.to(user._id.toString()).emit('account_suspended', { suspensionId: user.suspensionId });

      // Send an automated support message
      const newMessage = await SuspensionMessage.create({
        suspensionId: user.suspensionId,
        senderRole: 'superadmin',
        senderId: req.user._id,
        message: 'Your account has been suspended. Please use this chat to contact support.',
      });
      io.to(`suspension_${user.suspensionId}`).emit('new_suspension_message', newMessage);
    } catch (notifyErr) {
      console.error('Suspension realtime notification error (non-fatal):', notifyErr);
    }

    res.status(200).json({
      message: emailSent
        ? 'Gym owner account suspended and email notification sent.'
        : 'Gym owner account suspended.',
      emailSent,
      suspensionId: user.suspensionId,
    });
  } catch (error: any) {
    console.error('Suspend Gym Owner Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getGymOwnersList = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const gymOwners = await User.find({ role: 'gym_owner' }).select('name email status');
    const ownersWithGyms = await Promise.all(gymOwners.map(async (o) => {
      const gym = await Gym.findOne({ ownerId: o._id }).select('name');
      if (!gym) return null;
      return { id: o._id, ownerName: o.name, gymName: gym.name, status: o.status };
    }));
    
    const filteredOwners = ownersWithGyms.filter(o => o !== null);
    res.status(200).json(filteredOwners);
  } catch (error: any) {
    console.error('Get Gym Owners List Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const sendBroadcast = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const { subject, message, recipientIds } = req.body;
    
    if (!subject || !message || !recipientIds || !Array.isArray(recipientIds)) {
      res.status(400).json({ message: 'Missing subject, message, or recipientIds' });
      return;
    }

    const broadcast = new Broadcast({ subject, message, recipients: recipientIds });
    await broadcast.save();

    const notifications = recipientIds.map(id => ({
      userId: id,
      title: subject,
      message,
      type: 'broadcast',
      broadcastId: broadcast._id,
      isRead: false
    }));

    await Notification.insertMany(notifications);

    const io = getIO();
    recipientIds.forEach(id => {
      io.to(id.toString()).emit('new_notification', {
        title: subject,
        message,
        type: 'broadcast'
      });
    });

    res.status(201).json(broadcast);
  } catch (error: any) {
    console.error('Send Broadcast Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getBroadcastHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const broadcasts = await Broadcast.find().sort({ createdAt: -1 });
    res.status(200).json(broadcasts);
  } catch (error: any) {
    console.error('Get Broadcast History Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const getBroadcastStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const { broadcastId } = req.params;
    
    if (!broadcastId) {
      res.status(400).json({ message: 'Broadcast ID is required' });
      return;
    }

    const notifications = await Notification.find({ broadcastId: broadcastId as string }).populate('userId', 'name');
    const statusList = await Promise.all(notifications.map(async (n) => {
      const user = n.userId as any;
      const gym = await Gym.findOne({ ownerId: user._id }).select('name');
      return {
        userId: user._id,
        ownerName: user.name,
        gymName: gym?.name || 'No Gym',
        isRead: n.isRead,
        readAt: n.isRead ? n.updatedAt : null
      };
    }));
    
    res.status(200).json(statusList);
  } catch (error: any) {
    console.error('Get Broadcast Status Error:', error);
    res.status(500).json({ message: error.message });
  }
};

export const reactivateGymOwner = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id as string)) {
      res.status(400).json({ message: 'Invalid Gym ID' });
      return;
    }

    const gym = await Gym.findById(id).populate('ownerId');
    if (!gym) {
      res.status(404).json({ message: 'Gym not found' });
      return;
    }

    const owner = gym.ownerId as any;
    if (!owner) {
      res.status(404).json({ message: 'Gym owner not found' });
      return;
    }

    const user = await User.findById(owner._id);
    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.status = 'active';
    await user.save();

    let emailSent = false;
    if (user.email) {
      try {
        await sendReactivationEmail(user.email, user.name, gym.name);
        emailSent = true;
      } catch (emailErr) {
        console.error('Reactivation email send error (non-fatal):', emailErr);
      }
    }

    try {
      const io = getIO();
      // Emit to both user id room and suspension id room for broad coverage
      io.to(user._id.toString()).emit('account_reactivated', { message: 'Your account has been reactivated' });
      if (user.suspensionId) {
        io.to(`suspension_${user.suspensionId}`).emit('account_reactivated', { message: 'Your account has been reactivated' });
        
        // Send an automated support message
        const newMessage = await SuspensionMessage.create({
          suspensionId: user.suspensionId,
          senderRole: 'superadmin',
          senderId: req.user._id, // Assuming req.user is the superadmin who is doing the reactivation
          message: 'Your account has been reactivated successfully.',
        });
        io.to(`suspension_${user.suspensionId}`).emit('new_suspension_message', newMessage);
      }
    } catch (notifyErr) {
      console.error('Reactivation realtime notification error (non-fatal):', notifyErr);
    }

    res.status(200).json({
      message: emailSent
        ? 'Gym owner suspension revoked and email notification sent.'
        : 'Gym owner suspension revoked.',
      emailSent,
    });
  } catch (error: any) {
    console.error('Reactivate Gym Owner Error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get report data for CSV generation
// @route   GET /api/superadmin/reports
// @access  Private (Superadmin)
export const getReportData = async (req: AuthRequest, res: Response) => {
  try {
    if (!checkSuperadmin(req, res)) return;
    const { type, range } = req.query;
    
    let startDate = new Date(0);
    let endDate = new Date();
    const now = new Date();
    
    if (range === 'Last 7 Days') {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (range === 'Last 30 Days') {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (range === 'This Month') {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (range === 'Last Month') {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
    } else if (range === 'This Year') {
      startDate = new Date(now.getFullYear(), 0, 1);
    }

    const dateFilter = { $gte: startDate, $lte: endDate };

    let reportData: any[] = [];

    if (type === 'Financial Summary' || type === 'Payouts & Settlements') {
      const platformPayments = await fetchPlatformSubscriptionFees();
      const filtered = platformPayments.filter(
        (p) => p.date >= startDate && p.date <= endDate
      );

      reportData = filtered.map(p => ({
        Date: p.date.toLocaleDateString(),
        Gym: p.gymName,
        Owner: p.ownerName,
        Plan: p.plan,
        Amount: p.amount,
        Method: p.paymentMethod,
        Status: p.status,
      }));
    } else if (type === 'Gym Growth & Signups' || type === 'Subscription Plan Churn') {
      const gyms = await Gym.find({ createdAt: dateFilter }).sort({ createdAt: -1 }).lean();
      
      reportData = gyms.map(g => ({
        Date: new Date(g.createdAt).toLocaleDateString(),
        Name: g.name,
        Status: g.trialActive ? 'Trial' : 'Active',
        Plan: g.subscriptionPlan || 'Basic',
        Contact: g.contactPhone || 'N/A',
      }));
    } else {
      reportData = [{ message: 'Unknown report type' }];
    }

    res.status(200).json(reportData);
  } catch (error: any) {
    console.error('Error generating report:', error);
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// Settings & Notifications Management
// ==========================================

export const updateSettings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { systemAlerts, newGymSignups, paymentReceived, paymentFailures } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    user.settings = {
      ...user.settings,
      systemAlerts: systemAlerts ?? user.settings?.systemAlerts ?? true,
      newGymSignups: newGymSignups ?? user.settings?.newGymSignups ?? true,
      paymentReceived: paymentReceived ?? user.settings?.paymentReceived ?? true,
      paymentFailures: paymentFailures ?? user.settings?.paymentFailures ?? true,
      emailNotifications: user.settings?.emailNotifications ?? true,
      pushNotifications: user.settings?.pushNotifications ?? true,
      twoFactorEnabled: user.settings?.twoFactorEnabled ?? false,
    };

    await user.save();
    res.status(200).json(user.settings);
  } catch (error: any) {
    console.error('Error updating settings:', error);
    res.status(500).json({ message: error.message });
  }
};

// --- Notification Dispatch Helper ---
const dispatchNotificationToSuperadmins = async (
  type: 'registration' | 'payment' | 'system' | 'support',
  title: string,
  message: string,
  route: string,
  settingKey: 'systemAlerts' | 'newGymSignups' | 'paymentReceived' | 'paymentFailures'
) => {
  const superadmins = await User.find({ role: 'superadmin' });
  const io = require('../services/socket').getIO();

  for (const admin of superadmins) {
    // Check if this admin has the relevant notification setting enabled
    const settings = admin.settings as any;
    if (settings && settings[settingKey] === true) {
      // 1. Save to DB
      const Notification = require('../models/Notification.model').default;
      const notif = await Notification.create({
        userId: admin._id,
        title,
        message,
        type,
        route,
      });

      // 2. Emit via Socket
      io.to('superadmin').emit('notification', notif);
    }
  }
};

export const simulatePaymentReceived = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await dispatchNotificationToSuperadmins(
      'payment',
      'Payment Received',
      'Received $299 from Gold Gym for Pro Plan.',
      '/finance',
      'paymentReceived'
    );
    res.status(200).json({ message: 'Payment notification dispatched if enabled.' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const simulatePaymentFailed = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await dispatchNotificationToSuperadmins(
      'payment',
      'Payment Failed',
      'Subscription renewal failed for Iron Fitness.',
      '/finance',
      'paymentFailures'
    );
    res.status(200).json({ message: 'Payment failure notification dispatched if enabled.' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const simulateSystemAlert = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await dispatchNotificationToSuperadmins(
      'system',
      'System Update',
      'Server health check completed successfully.',
      '/settings',
      'systemAlerts'
    );
    res.status(200).json({ message: 'System alert dispatched if enabled.' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

// --- Admins Management ---

export const getAdmins = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    // Get all users with role superadmin
    const admins = await User.find({ role: 'superadmin' }).select('-password');
    res.json(admins);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const createAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    // Only master admin (no createdBy) can create admins
    if (req.user?.createdBy) {
      res.status(403).json({ message: 'Forbidden. Only the master admin can add sub-admins.' });
      return;
    }

    const { name, email, password } = req.body;
    
    const existing = await User.findOne({ email });
    if (existing) {
      res.status(400).json({ message: 'User with this email already exists' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newAdmin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'superadmin',
      isEmailVerified: true,
      createdBy: req.user._id,
    });

    res.status(201).json({ message: 'Admin created successfully', admin: { _id: newAdmin._id, name: newAdmin.name, email: newAdmin.email } });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const revokeAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!checkSuperadmin(req, res)) return;

    const { id } = req.params;

    const adminToRevoke = await User.findById(id);
    if (!adminToRevoke) {
      res.status(404).json({ message: 'Admin not found' });
      return;
    }

    if (adminToRevoke.role !== 'superadmin') {
      res.status(400).json({ message: 'User is not an admin' });
      return;
    }

    // Only master admin can revoke
    if (req.user?.createdBy) {
      res.status(403).json({ message: 'Forbidden. Only the master admin can revoke admins.' });
      return;
    }

    // Cannot revoke oneself
    if (req.user?._id.toString() === adminToRevoke._id.toString()) {
      res.status(400).json({ message: 'Cannot revoke your own account' });
      return;
    }

    await User.findByIdAndDelete(id);
    res.json({ message: 'Admin access revoked' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
