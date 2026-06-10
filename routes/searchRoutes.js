const express = require("express");
const router = express.Router();

const { searchProfiles, getFilterOptions } = require("../controllers/searchController");
const { protect } = require("../middleware/auth");

router.get("/filters", getFilterOptions);           // Public: dropdown options
router.get("/", protect, searchProfiles);           // Private: profile search

module.exports = router;
