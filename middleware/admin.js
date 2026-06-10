/**
 * Admin guard — must be used AFTER protect middleware
 */
const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "Access denied. Admin privileges required.",
  });
};

/**
 * Premium guard — only premium or admin users
 */
const premiumOnly = (req, res, next) => {
  if (req.user && (req.user.isPremium || req.user.role === "admin")) {
    return next();
  }
  return res.status(403).json({
    success: false,
    message: "This feature is available for premium members only.",
  });
};

module.exports = { adminOnly, premiumOnly };
