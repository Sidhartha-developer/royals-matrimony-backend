const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// ─────────────────────────────────────────────
// 📸 Image Schema
// ─────────────────────────────────────────────
const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
  },
  { _id: false }
);

// ─────────────────────────────────────────────
// 👤 User Schema
// ─────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    // ── Identity ─────────────────────────────
    name: {
      type: String,
      required: true,
      trim: true,
    },

    userId: {
  type: String,
  unique: true,
},

    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email"],
      sparse: true,
    },

    mobile: {
      type: String,
      required: true,
      unique: true,
      match: [/^[6-9]\d{9}$/, "Valid 10-digit mobile required"],
    },

    password: {
      type: String,
      minlength: 8,
      select: false,
    },

    otp: { type: String, select: false },
    otpExpires: { type: Date, select: false },
    isMobileVerified: { type: Boolean, default: false },

    // ── Role ─────────────────────────────
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    // ─────────────────────────────────────
    // 🧾 BASIC INFO
    // ─────────────────────────────────────
    basicInfo: {
      firstName: String,
      lastName: String,
      gender: { type: String, enum: ["male", "female", "other"] },
      dateOfBirth: Date,
      age: Number,
      onBehalf: String,
      motherTongue: String,
      maritalStatus: String,
      children: Number,
    },

    // ─────────────────────────────────────
    // 💼 PROFESSIONAL
    // ─────────────────────────────────────
    professional: {
      education: String,
      profession: String,
      annualIncome: String,
    },

    // ─────────────────────────────────────
    // 📍 ADDRESS
    // ─────────────────────────────────────
    presentAddress: {
      country: String,
      state: String,
      city: String,
      postalCode: String,
    },

    permanentAddress: {
      country: String,
      state: String,
      city: String,
      postalCode: String,
    },

    // ─────────────────────────────────────
    // 👨‍👩‍👧 FAMILY
    // ─────────────────────────────────────
    family: {
      father: String,
      fatherOccupation: String,
      mother: String,
      motherOccupation: String,
      brothers: Number,
      sisters: Number,
      aboutFamily: String,
    },

    // ─────────────────────────────────────
    // 🧬 RELIGION & SOCIAL
    // ─────────────────────────────────────
    religionInfo: {
      religion: String,
      caste: String,
      subCaste: String,
      ethnicity: String,
      personalValue: String,
      familyValue: String,
      communityValue: String,
    },

    // ─────────────────────────────────────
    // 🧘 LIFESTYLE
    // ─────────────────────────────────────
    lifestyle: {
      diet: String,
      drink: String,
      smoke: String,
      livingWith: String,
    },

    // ─────────────────────────────────────
    // 💪 PHYSICAL
    // ─────────────────────────────────────
    physical: {
      height: String,
      weight: Number,
      bodyType: String,
      complexion: String,
      eyeColor: String,
      hairColor: String,
      bloodGroup: String,
      disability: String,
    },

    // ─────────────────────────────────────
    // 🧠 PERSONALITY
    // ─────────────────────────────────────
    personality: {
      traits: String,
      affection: String,
      humor: String,
      politicalViews: String,
      religiousService: String,
    },

    // ─────────────────────────────────────
    // 🌍 RESIDENCY
    // ─────────────────────────────────────
    residency: {
      birthCountry: String,
      residencyCountry: String,
      growUpCountry: String,
      immigrationStatus: String,
    },

    // ─────────────────────────────────────
    // 🗣 LANGUAGE
    // ─────────────────────────────────────
    language: {
      motherTongue: String,
      knownLanguages: [String],
    },

    // ─────────────────────────────────────
    // 🎯 HOBBIES & INTERESTS
    // ─────────────────────────────────────
    hobbies: {
      hobbies: String,
      interests: String,
      music: String,
      books: String,
      movies: String,
      tvShows: String,
      sports: String,
      fitness: String,
      cuisines: String,
      dressStyle: String,
    },

    // ─────────────────────────────────────
    // 🔮 HOROSCOPE
    // ─────────────────────────────────────
    horoscope: {
      timeOfBirth: String,
      cityOfBirth: String,
      sunSign: String,
      moonSign: String,
      nakshatra: String,
      gana: String,
      nadi: String,
      manglik: String,
    },

    // ─────────────────────────────────────
    // ❤️ PARTNER PREFERENCES
    // ─────────────────────────────────────
    partnerPreferences: {
      minHeight: String,
      maxWeight: Number,
      maritalStatus: String,
      childrenAcceptable: String,
      religion: String,
      caste: String,
      subCaste: String,
      language: String,
      education: String,
      profession: String,
      smoking: String,
      drinking: String,
      diet: String,
      bodyType: String,
      manglik: String,
      country: String,
      state: String,
      familyValue: String,
      complexion: String,
    },

    // ─────────────────────────────────────
    // 🎓 EDUCATION (ARRAY)
    // ─────────────────────────────────────
    education: [
      {
        degree: String,
        institution: String,
        startYear: Number,
        endYear: Number,
        isCurrent: Boolean,
        isHighest: Boolean,
      },
    ],

    // ─────────────────────────────────────
    // 💼 CAREER (ARRAY)
    // ─────────────────────────────────────
    career: [
      {
        designation: String,
        company: String,
        startYear: Number,
        endYear: Number,
        isCurrent: Boolean,
      },
    ],

    // ─────────────────────────────────────
    // 📝 INTRO
    // ─────────────────────────────────────
    introduction: String,
    profileCompletion: { type: Number, default: 0 },

    // ─────────────────────────────────────
    // 📸 MEDIA
    // ─────────────────────────────────────
    images: {
      type: [imageSchema],
      default: [],
      validate: [(arr) => arr.length <= 10],
    },

    // ─────────────────────────────────────
    // 💎 PREMIUM
    // ─────────────────────────────────────
    isPremium: { type: Boolean, default: false },
    premiumPackage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Package",
      default: null,
    },
    premiumExpiresAt: Date,

    // ─────────────────────────────────────
    // 📊 STATS
    // ─────────────────────────────────────
    stats: {
      interestsRemaining: { type: Number, default: 0 },
      contactViewsRemaining: { type: Number, default: 0 },
      profileViewsRemaining: { type: Number, default: 0 },
      imagesRemaining: { type: Number, default: 10 },
    },

    // ─────────────────────────────────────
    // ⚙️ ADMIN
    // ─────────────────────────────────────
    isApproved: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    // ─────────────────────────────────────
    // 🔐 SECURITY
    // ─────────────────────────────────────
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },

    lastLogin: Date,
  },
  { timestamps: true }
);

// ─────────────────────────────────────────────
// 🔐 PASSWORD HASH
// ─────────────────────────────────────────────
userSchema.pre("save", async function (next) {

  // 🔥 GENERATE USER ID
  if (!this.userId) {
    const random = Math.floor(100000 + Math.random() * 900000);
    this.userId = `RM${random}`;
  }

  // 🔐 PASSWORD HASH
  if (!this.isModified("password")) return next();
  if (!this.password) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);

  next();
});

// ─────────────────────────────────────────────
// 🔑 METHODS
// ─────────────────────────────────────────────
userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.toSafeObject = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otp;
  delete obj.otpExpires;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
