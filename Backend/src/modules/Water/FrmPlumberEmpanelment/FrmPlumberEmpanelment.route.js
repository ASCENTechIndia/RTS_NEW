
const express = require("express");

const {
  submitPlumberEmpanelment,
} = require("./FrmPlumberEmpanelment.controller");

const router = express.Router();

router.post("/submit", submitPlumberEmpanelment);

module.exports = router;
