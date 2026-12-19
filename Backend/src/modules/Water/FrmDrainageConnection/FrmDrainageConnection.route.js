
const express = require("express");

const {
  submitDrainageConnection,
} = require("./FrmDrainageConnection.controller");

const router = express.Router();

router.post("/submit", submitDrainageConnection);

module.exports = router;
