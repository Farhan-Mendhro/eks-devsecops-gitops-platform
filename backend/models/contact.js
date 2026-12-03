import { Schema, model } from 'mongoose';

const contactSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  company: { type: String, default: '', trim: true },
  build: { type: [String], default: [] },
  budget: { type: String, default: '', trim: true },
  timeline: { type: String, default: 'As soon as possible', trim: true },
  message: { type: String, required: true, trim: true },
  createdAt: { type: Date, default: Date.now },
});

export default model('Contact', contactSchema);
