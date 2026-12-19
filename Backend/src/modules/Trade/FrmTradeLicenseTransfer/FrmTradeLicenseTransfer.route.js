
const express = require("express");

const {
  submitTradeLicenseTransfer,
} = require("./FrmTradeLicenseTransfer.controller");

const router = express.Router();

router.post("/submit", submitTradeLicenseTransfer);

module.exports = router;
