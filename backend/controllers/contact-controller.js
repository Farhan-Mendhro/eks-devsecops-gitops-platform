import mongoose from 'mongoose';
import Contact from '../models/contact.js';
import { HTTP_STATUS } from '../utils/constants.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const createContactHandler = async (req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message: 'Database is unavailable. Please try again later.',
      });
    }

    const {
      name,
      email,
      company = '',
      build = [],
      budget = '',
      timeline = 'As soon as possible',
      message,
    } = req.body || {};

    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim() : '';
    const cleanMessage = typeof message === 'string' ? message.trim() : '';

    if (!cleanName || !EMAIL_REGEX.test(cleanEmail) || cleanMessage.length < 10) {
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'Enter your name, a valid email, and a project description (10+ characters).',
      });
    }

    if (cleanName.length > 100 || cleanEmail.length > 150 || cleanMessage.length > 2000) { // Block oversized text inputs.
      return res.status(HTTP_STATUS.BAD_REQUEST).json({
        success: false,
        message: 'One or more fields are too long.',
      });
    }

    const cleanBuild = Array.isArray(build)
      ? build
          .filter((item) => typeof item === 'string' && item.trim())
          .map((item) => item.trim().slice(0, 50)) // Keep each tag short.
          .slice(0, 10) // Allow at most 10 tags.
      : [];

    const savedContact = await Contact.create({
      name: cleanName,
      email: cleanEmail,
      company: typeof company === 'string' ? company.trim().slice(0, 100) : '', // Cap optional text length.
      build: cleanBuild,
      budget: typeof budget === 'string' ? budget.trim().slice(0, 50) : '', // Cap optional text length.
      timeline: typeof timeline === 'string' && timeline.trim() ? timeline.trim().slice(0, 50) : 'As soon as possible',
      message: cleanMessage,
    });

    return res.status(201).json({
      success: true,
      message: 'Your project brief has been received.',
      id: savedContact._id,
    });
  } catch (err) {
    console.error('Failed to save contact inquiry:', err); // Keep technical details in backend logs

    return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: 'Failed to save your inquiry. Please try again later.', // Show users a safe message
    });
  }
};
