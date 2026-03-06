const express = require('express');
const { body } = require('express-validator');
const { signup, login, getMe, updateProfile } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ── Signup ─────────────────────────────────────────────────────────────────────
router.post(
  '/signup',
  [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 80 }),
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').optional().isIn(['doctor', 'patient']).withMessage('Role must be doctor or patient'),
    body('emergencyContactPhone').optional().trim(),
    body('emergencyContactName').optional().trim(),
  ],
  signup
);

// ── Login ──────────────────────────────────────────────────────────────────────
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Valid email is required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

// ── Get Current User ───────────────────────────────────────────────────────────
router.get('/me', authenticate, getMe);

// ── Update Profile ─────────────────────────────────────────────────────────────
router.put('/update-profile', authenticate, updateProfile);

module.exports = router;