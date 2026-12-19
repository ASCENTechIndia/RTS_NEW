
const express = require("express");

const {
  submitTradeLicense,
} = require("./FrmTradeLicense.controller");

const router = express.Router();

router.post("/submit", submitTradeLicense);

module.exports = router;
