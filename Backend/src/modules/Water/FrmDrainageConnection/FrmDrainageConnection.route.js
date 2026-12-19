const express = require("express");
const auth = require("../../../middlewares/auth.middleware");
const {
  submitDrainageConnection,
} = require("./FrmDrainageConnection.controller");

const router = express.Router();

router.post("/submit", auth(), submitDrainageConnection);

module.exports = router;
