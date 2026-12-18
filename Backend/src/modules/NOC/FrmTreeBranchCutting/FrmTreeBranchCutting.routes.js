const express = require("express");
const router = express.Router();

const controller = require("./FrmTreeBranchCutting.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  frmTreeBranchCuttingSchema,
} = require("./FrmTreeBranchCutting.validation");

router.post(
  "/submit",
  auth(),
  validate(frmTreeBranchCuttingSchema),
  controller.submitTreeBranchCutting
);

module.exports = router;
