const {
  getActivePlanForUser,
  getLimitStatus,
} = require("../utils/planPolicy");

exports.getActivePlan = async (req, res, next) => {
  try {
    const activePlan = await getActivePlanForUser(req.user);

    req.plan = activePlan?.plan || null;
    req.planMeta = activePlan
      ? {
          source: activePlan.source,
          expiresAt: activePlan.expiresAt,
          paymentId: activePlan.payment?._id || null,
        }
      : null;

    next();
  } catch (error) {
    next(error);
  }
};

exports.requireAccess = (featureKey) => {
  return (req, res, next) => {
    const allowed = req.plan?.features?.access?.[featureKey] === true;

    if (!allowed) {
      return res.status(403).json({
        success: false,
        code: "FEATURE_LOCKED",
        feature: featureKey,
        message: "Upgrade your plan to use this feature",
      });
    }

    next();
  };
};

exports.checkLimit = (limitKey, getUsageFn) => {
  return async (req, res, next) => {
    try {
      const limit = req.plan?.features?.limits?.[limitKey];
      const emptyStatus = getLimitStatus(limit, 0);

      if (emptyStatus.unlimited) {
        return next();
      }

      if (emptyStatus.locked) {
        return res.status(403).json({
          success: false,
          code: "FEATURE_LOCKED",
          feature: limitKey,
          limit: emptyStatus.limit,
          message: "Upgrade your plan to use this feature",
        });
      }

      const used = await getUsageFn(req);
      const status = getLimitStatus(limit, used);

      if (!status.allowed) {
        return res.status(403).json({
          success: false,
          code: "LIMIT_REACHED",
          feature: limitKey,
          used,
          limit: status.limit,
          message: `${limitKey.replaceAll("_", " ")} limit reached`,
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
