import { Schema, model } from 'mongoose';

const signupGrantSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  credits: { type: Number, required: true },
}, { timestamps: true, collection: 'signup_grants' });

export const SignupGrant = model('SignupGrant', signupGrantSchema);
