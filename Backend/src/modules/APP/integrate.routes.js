const express = require("express");
const router = express.Router();
const controller = require("./integrate.controller");

router.post("/integrate", controller.fetchIntegrateParams);

module.exports = router;
