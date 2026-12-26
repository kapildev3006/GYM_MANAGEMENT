import mongoose, { Schema, Document } from 'mongoose';

export interface ISubscriptionPayment extends Document {
  gymId: mongoose.Types.ObjectId;
  ownerId: mongoose.Types.ObjectId;
  plan: string;
  billingCycle: string;
  amount: number;
  currency: string;
  paymentMethod: string;
  status: string;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPaymentSchema: Schema = new Schema(
  {
    gymId: { type: mongoose.Schema.Types.ObjectId, ref: 'Gym', required: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    plan: { type: String, required: true },
    billingCycle: { type: String, default: 'monthly' },
    amount: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    paymentMethod: { type: String, default: 'Credit Card' },
    status: { type: String, default: 'Completed' },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model<ISubscriptionPayment>(
  'SubscriptionPayment',
  SubscriptionPaymentSchema
);
