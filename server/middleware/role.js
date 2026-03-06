/**
 * Role-based access control middleware factory.
 * Usage: requireRole('doctor') or requireRole('doctor', 'admin')
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.',
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}.`,
      });
    }

    next();
  };
};

/**
 * Doctor-only middleware shorthand.
 */
const doctorOnly = requireRole('doctor');

/**
 * Patient-only middleware shorthand.
 */
const patientOnly = requireRole('patient');

module.exports = { requireRole, doctorOnly, patientOnly };