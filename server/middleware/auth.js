const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Authenticate middleware
 * Verifies JWT token and attaches user to request object.
 */
const authenticate = async (req, res, next) => {
    try {
        let token;

        // Check if token exists in header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({ success: false, message: 'Not authorized, no token provided' });
        }

        try {
            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');

            // Get user from token
            const user = await User.findById(decoded.userId || decoded.sub).select('-password');

            if (!user) {
                return res.status(401).json({ success: false, message: 'Not authorized, user not found' });
            }

            // Attach to request
            req.user = user;
            req.userId = user._id;

            next();
        } catch (error) {
            console.error('JWT Verification Error:', error);
            return res.status(401).json({ success: false, message: 'Not authorized, token failed' });
        }
    } catch (error) {
        next(error);
    }
};

module.exports = { authenticate };
