const { getLimitStatus } = require("./planPolicy");

exports.isLocked = (limit, used = 0) => !getLimitStatus(limit, used).allowed;
