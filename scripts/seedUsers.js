const mongoose = require("mongoose");
const { faker } = require("@faker-js/faker");
const dotenv = require("dotenv");

dotenv.config();

const User = require("../models/User");

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("DB Connected"))
  .catch((err) => console.log(err));

// 🔥 Generate valid Indian mobile
const generateMobile = () => {
  return "9" + Math.floor(100000000 + Math.random() * 900000000);
};

// 🔥 Generate RM ID
const generateUserId = () => {
  return "RM" + Math.floor(100000 + Math.random() * 900000);
};

const createUsers = async () => {
  try {
    console.log("🧹 Clearing old users...");
    await User.deleteMany({ role: "user" });

    console.log("🚀 Seeding new users...");

    for (let i = 0; i < 50; i++) {
      const gender = faker.helpers.arrayElement(["male", "female"]);

      await User.create({
        // 🔥 PUBLIC ID
        userId: generateUserId(),

        name: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),

        // ✅ IMPORTANT → will be hashed by pre-save
        password: "Password123",

        mobile: generateMobile(),

        // 🔥 MATCH YOUR SCHEMA
        basicInfo: {
          gender: gender,
          age: faker.number.int({ min: 21, max: 35 }),
        },

        presentAddress: {
          city: faker.location.city(),
        },

        // 🔥 RANDOM PROFILE IMAGE
        images: [
          {
            url: `https://randomuser.me/api/portraits/${
              gender === "male" ? "men" : "women"
            }/${faker.number.int({ min: 1, max: 99 })}.jpg`,
            publicId: faker.string.uuid(),
          },
        ],

        isApproved: true,
        isPremium: faker.datatype.boolean(),
        isActive: true,

        role: "user",
      });
    }

    console.log("🔥 Users seeded successfully with images + IDs");
    process.exit();
  } catch (err) {
    console.log("❌ ERROR:", err);
    process.exit(1);
  }
};

createUsers();