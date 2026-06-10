const PROFILE_COMPLETION_SECTIONS = [
  {
    key: "basicInfo",
    fields: ["firstName", "lastName", "gender", "maritalStatus", "dateOfBirth"],
  },
  {
    key: "religionInfo",
    fields: ["religion", "caste"],
  },
  {
    key: "professional",
    fields: ["profession", "education", "annualIncome"],
  },
  {
    key: "presentAddress",
    fields: ["country", "state", "city"],
  },
  {
    key: "permanentAddress",
    fields: ["country", "state", "city"],
  },
  {
    key: "lifestyle",
    fields: ["diet", "drink", "smoke"],
  },
  {
    key: "physical",
    fields: ["height", "weight", "bodyType"],
  },
];

const hasValue = (value) => {
  if (Array.isArray(value)) return value.length > 0;
  return value !== null && value !== undefined && String(value).trim() !== "";
};

const calculateProfileCompletion = (user) => {
  let total = 0;
  let filled = 0;
  const missing = [];

  PROFILE_COMPLETION_SECTIONS.forEach((section) => {
    section.fields.forEach((field) => {
      total += 1;

      if (hasValue(user?.[section.key]?.[field])) {
        filled += 1;
      } else {
        missing.push(`${section.key}.${field}`);
      }
    });
  });

  return {
    total,
    filled,
    missing,
    percentage: total === 0 ? 0 : Math.round((filled / total) * 100),
  };
};

module.exports = {
  PROFILE_COMPLETION_SECTIONS,
  calculateProfileCompletion,
};
