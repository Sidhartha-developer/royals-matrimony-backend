/**
 * Run with:  node scripts/seedAdmin.js
 * Seeds: Admin user + default packages
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const connectDB = require("../config/db");
const User = require("../models/User");
const Package = require("../models/Package");

const packageFeatures = ({
  imageAccess = false,
  contactAccess = false,
  interestsPerDay = 5,
  profileViewsPerDay = 10,
  shortlistLimit = 5,
  photoUploadLimit = 3,
  contactLimit = -1,
  highlight = false,
  priority = false,
  verifiedBadge = false,
  topSearch = false,
  personalAssistance = false,
  videoProfile = false,
} = {}) => ({
  access: {
    image_access: imageAccess,
    contact_access: contactAccess,
  },
  limits: {
    interests_per_day: interestsPerDay,
    profile_views_per_day: profileViewsPerDay,
    shortlist_limit: shortlistLimit,
    photo_upload_limit: photoUploadLimit,
    contact_limit: contactLimit,
  },
  boosts: {
    highlight,
    priority,
    verified_badge: verifiedBadge,
    top_search: topSearch,
    personal_assistance: personalAssistance,
    video_profile: videoProfile,
  },
});

const DEFAULT_PACKAGES = [
  {
    name: "Free",
    price: 0,
    duration: 365,
    sortOrder: 1,
    features: packageFeatures(),
  },
  {
    name: "Silver",
    price: 999,
    duration: 90,
    sortOrder: 2,
    features: packageFeatures({
      imageAccess: true,
      contactAccess: true,
      interestsPerDay: 25,
      profileViewsPerDay: 50,
      shortlistLimit: 25,
      photoUploadLimit: 6,
      contactLimit: 25,
      priority: true,
    }),
  },
  {
    name: "Gold",
    price: 1999,
    duration: 180,
    sortOrder: 3,
    features: packageFeatures({
      imageAccess: true,
      contactAccess: true,
      interestsPerDay: 0,
      profileViewsPerDay: 0,
      shortlistLimit: 0,
      photoUploadLimit: 10,
      contactLimit: 0,
      highlight: true,
      priority: true,
      verifiedBadge: true,
      topSearch: true,
    }),
  },
  {
    name: "Diamond",
    price: 3999,
    duration: 365,
    sortOrder: 4,
    features: packageFeatures({
      imageAccess: true,
      contactAccess: true,
      interestsPerDay: 0,
      profileViewsPerDay: 0,
      shortlistLimit: 0,
      photoUploadLimit: 10,
      contactLimit: 0,
      highlight: true,
      priority: true,
      verifiedBadge: true,
      topSearch: true,
      personalAssistance: true,
      videoProfile: true,
    }),
  },
];

const seed = async () => {
  await connectDB();

  console.log("\n🌱 Starting seed...\n");

  // ── 1. Seed Admin ─────────────────────────────────────────────────────────
  const adminEmail = process.env.ADMIN_EMAIL || "admin@matrimony.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123456";

  const existingAdmin = await User.findOne({ email: adminEmail });

  if (existingAdmin) {
    console.log(`⚠️  Admin already exists: ${adminEmail}`);
  } else {
    const admin = await User.create({
      name: "Super Admin",
      email: adminEmail,
      mobile: "9000000000",
      password: adminPassword,
      gender: "male",
      age: 30,
      role: "admin",
      isApproved: true,
      isActive: true,
    });
    console.log(`✅ Admin created: ${admin.email}`);
  }

  // ── 2. Seed Packages ──────────────────────────────────────────────────────
  for (const pkgData of DEFAULT_PACKAGES) {
    const existing = await Package.findOne({ name: pkgData.name });
    if (existing) {
      console.log(`⚠️  Package '${pkgData.name}' already exists — skipping.`);
    } else {
      await Package.create(pkgData);
      console.log(`✅ Package '${pkgData.name}' created — ₹${pkgData.price} / ${pkgData.duration} days`);
    }
  }

  console.log("\n✨ Seed complete!\n");
  await mongoose.connection.close();
  process.exit(0);
};

seed().catch((err) => {
  console.error("❌ Seed failed:", err.message);
  process.exit(1);
});
