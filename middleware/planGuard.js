const { getActivePlan, requireAccess, checkLimit } = require("./plan");

const {
  getTodayInterestCount,
  getContactViewCountForLimit,
  getTodayProfileViewCount,
} = require("../utils/usage");

const featureMap = {
  contact: [requireAccess("contact_access")],

  image: [requireAccess("image_access")],

  interest: [checkLimit("interests_per_day", getTodayInterestCount)],

  contact_limit: [
    requireAccess("contact_access"),
    checkLimit("contact_limit", getContactViewCountForLimit),
  ],

  // 🔥 ADD THIS
  profile_view: [
    checkLimit("profile_views_per_day", getTodayProfileViewCount),
  ],
};

exports.checkFeatureAccess = (feature) => {
  return async (req, res, next) => {
    const middlewares = [getActivePlan, ...(featureMap[feature] || [])];
    let index = 0;

    const run = (error) => {
      if (error) return next(error);

      const middleware = middlewares[index];
      index += 1;

      if (!middleware) return next();

      return middleware(req, res, run);
    };

    return run();
  };
};