
const express = require("express");
const auth = require("../../../middlewares/auth.middleware")

const {
  submitTradeLicense,
} = require("./FrmTradeLicense.controller");

const router = express.Router();

router.post("/submit",auth(), submitTradeLicense);

module.exports = router;
