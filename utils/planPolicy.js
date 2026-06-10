const Payment = require("../models/Payment");
const Package = require("../models/Package");

const LOCKED_FEATURES = Object.freeze({
  access: {
    image_access: false,
    contact_access: false,
  },
  limits: {
    interests_per_day: -1,
    profile_views_per_day: -1,
    shortlist_limit: -1,
    photo_upload_limit: -1,
    contact_limit: -1,
  },
  boosts: {
    highlight: false,
    priority: false,
    verified_badge: false,
    top_search: false,
    personal_assistance: false,
    video_profile: false,
  },
});

const LIMIT_KEYS = Object.keys(LOCKED_FEATURES.limits);
const ACCESS_KEYS = Object.keys(LOCKED_FEATURES.access);
const BOOST_KEYS = Object.keys(LOCKED_FEATURES.boosts);

const toBoolean = (value) => value === true;

const normalizeLimit = (value, fallback = -1) => {
  if (value === undefined || value === null || value === "") return fallback;

  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return fallback;

  return parsed;
};

const normalizeFeatures = (features = {}, fallback = LOCKED_FEATURES) => {
  const access = {};
  const limits = {};
  const boosts = {};

  ACCESS_KEYS.forEach((key) => {
    access[key] = toBoolean(features?.access?.[key] ?? fallback.access[key]);
  });

  LIMIT_KEYS.forEach((key) => {
    limits[key] = normalizeLimit(features?.limits?.[key], fallback.limits[key]);
  });

  BOOST_KEYS.forEach((key) => {
    boosts[key] = toBoolean(features?.boosts?.[key] ?? fallback.boosts[key]);
  });

  return { access, limits, boosts };
};

const buildPlanSnapshot = (pkg) => {
  if (!pkg) return null;

  const plainPkg = typeof pkg.toObject === "function" ? pkg.toObject() : pkg;

  return {
    _id: plainPkg._id,
    name: plainPkg.name,
    price: plainPkg.price,
    duration: plainPkg.duration,
    features: normalizeFeatures(plainPkg.features),
  };
};

const hasUsableFeatures = (plan) => !!plan?.features?.access && !!plan?.features?.limits;

const getActivePlanForUser = async (user) => {
  if (!user) return null;

  const now = new Date();

  const payment = await Payment.findOne({
    userId: user._id,
    status: "paid",
    expiresAt: { $gt: now },
  })
    .populate("packageId", "name price duration features")
    .sort({ paidAt: -1 })
    .lean();

  if (payment) {
    const snapshot = payment.packageSnapshot || {};
    const packagePlan = buildPlanSnapshot(payment.packageId);
    const plan = hasUsableFeatures(snapshot)
      ? {
          _id: payment.packageId?._id,
          name: snapshot.name,
          price: snapshot.price,
          duration: snapshot.duration,
          features: normalizeFeatures(snapshot.features),
        }
      : packagePlan;

    return {
      plan,
      source: hasUsableFeatures(snapshot) ? "payment_snapshot" : "package_fallback",
      expiresAt: payment.expiresAt,
      payment,
    };
  }

  if (
    user.isPremium &&
    user.premiumPackage &&
    user.premiumExpiresAt &&
    new Date(user.premiumExpiresAt) > now
  ) {
    const pkg = await Package.findById(user.premiumPackage).select(
      "name price duration features"
    );

    return {
      plan: buildPlanSnapshot(pkg),
      source: "user_premium_package",
      expiresAt: user.premiumExpiresAt,
      payment: null,
    };
  }

  return null;
};

const getLimitStatus = (limit, used = 0) => {
  const normalizedLimit = normalizeLimit(limit, -1);
  const normalizedUsed = Number.isFinite(Number(used)) ? Number(used) : 0;

  if (normalizedLimit === -1) {
    return { allowed: false, locked: true, unlimited: false, limit: normalizedLimit };
  }

  if (normalizedLimit === 0) {
    return { allowed: true, locked: false, unlimited: true, limit: normalizedLimit };
  }

  return {
    allowed: normalizedUsed < normalizedLimit,
    locked: false,
    unlimited: false,
    limit: normalizedLimit,
  };
};

module.exports = {
  LOCKED_FEATURES,
  normalizeFeatures,
  buildPlanSnapshot,
  getActivePlanForUser,
  getLimitStatus,
};
