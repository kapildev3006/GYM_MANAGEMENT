import mongoose, { Schema, Document } from 'mongoose';

export interface IRevokedToken extends Document {
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

const RevokedTokenSchema: Schema = new Schema(
  {
    token: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

RevokedTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model<IRevokedToken>('RevokedToken', RevokedTokenSchema);
