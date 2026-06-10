const User = require("../models/User");

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/search
// @desc    Search & filter approved user profiles
// @access  Private
// ─────────────────────────────────────────────────────────────────────────────
exports.searchProfiles = async (req, res, next) => {
  try {
    const {
      // Pagination
      page = 1,
      limit = 12,

      // Filters
      gender,
      ageMin,
      ageMax,
      religion,
      caste,
      city,
      state,
      country,
      maritalStatus,
      profession,
      education,
      isPremium,
      motherTongue,

      // Sorting
      sortBy = "createdAt",
      order = "desc",

      // Keyword search
      search,
    } = req.query;

    // ── Build filter ──────────────────────────────────────────────────────────
    const filter = {
      isApproved: true,
      isActive: true,
      role: "user",
      _id: { $ne: req.user._id }, // exclude self
    };

    // Gender: typically show opposite gender by default, but respect explicit param
    if (gender) {
      filter.gender = gender;
    } else {
      // Default: show opposite gender
      const oppositeGender = req.user.gender === "male" ? "female" : "male";
      filter.gender = oppositeGender;
    }

    // Age range
    if (ageMin || ageMax) {
      filter.age = {};
      if (ageMin) filter.age.$gte = Number(ageMin);
      if (ageMax) filter.age.$lte = Number(ageMax);
    }

    // Religion (case-insensitive)
    if (religion) {
      filter.religion = { $regex: religion, $options: "i" };
    }

    // Caste
    if (caste) {
      filter.caste = { $regex: caste, $options: "i" };
    }

    // Location filters
    if (city) filter["location.city"] = { $regex: city, $options: "i" };
    if (state) filter["location.state"] = { $regex: state, $options: "i" };
    if (country) filter["location.country"] = { $regex: country, $options: "i" };

    // Marital status
    if (maritalStatus) filter.maritalStatus = maritalStatus;

    // Profession
    if (profession) filter.profession = { $regex: profession, $options: "i" };

    // Education
    if (education) filter.education = { $regex: education, $options: "i" };

    // Mother tongue
    if (motherTongue) filter.motherTongue = { $regex: motherTongue, $options: "i" };

    // Premium status
    if (isPremium !== undefined) filter.isPremium = isPremium === "true";

    // Keyword search across name and bio
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { bio: { $regex: search, $options: "i" } },
        { profession: { $regex: search, $options: "i" } },
      ];
    }

    // ── Pagination ────────────────────────────────────────────────────────────
    const skip = (Number(page) - 1) * Number(limit);
    const sortOrder = order === "asc" ? 1 : -1;

    // ── Allowed sort fields (whitelist) ───────────────────────────────────────
    const allowedSorts = ["createdAt", "age", "name"];
    const finalSort = allowedSorts.includes(sortBy) ? sortBy : "createdAt";

    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          "name gender age religion profession location bio images isPremium createdAt maritalStatus education"
        )
        .sort({ [finalSort]: sortOrder })
        .skip(skip)
        .limit(Number(limit)),
      User.countDocuments(filter),
    ]);

    // Hide contact info for non-premium users
    const canViewContact = req.user.isPremium || req.user.role === "admin";
    const sanitizedUsers = users.map((u) => {
      const obj = u.toObject({ virtuals: true });
      if (!canViewContact) {
        delete obj.email;
        delete obj.mobile;
      }
      return obj;
    });

    res.status(200).json({
      success: true,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
      count: sanitizedUsers.length,
      users: sanitizedUsers,
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/search/filters
// @desc    Return distinct filter values (for frontend dropdowns)
// @access  Public
// ─────────────────────────────────────────────────────────────────────────────
exports.getFilterOptions = async (req, res, next) => {
  try {
    const [religions, states, professions, maritalStatuses] = await Promise.all([
      User.distinct("religion", { isApproved: true, isActive: true, religion: { $ne: null, $ne: "" } }),
      User.distinct("location.state", { isApproved: true, isActive: true }),
      User.distinct("profession", { isApproved: true, isActive: true, profession: { $ne: null, $ne: "" } }),
      User.distinct("maritalStatus", { isApproved: true, isActive: true }),
    ]);

    res.status(200).json({
      success: true,
      filters: {
        religions: religions.filter(Boolean).sort(),
        states: states.filter(Boolean).sort(),
        professions: professions.filter(Boolean).sort(),
        maritalStatuses,
        genders: ["male", "female", "other"],
        ageRange: { min: 18, max: 80 },
      },
    });
  } catch (error) {
    next(error);
  }
};
