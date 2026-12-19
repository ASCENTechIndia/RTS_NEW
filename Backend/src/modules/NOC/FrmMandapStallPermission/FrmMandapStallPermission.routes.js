const express = require("express");
const router = express.Router();

const controller = require("./FrmMandapStallPermission.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  frmMandapStallPermissionSchema,
} = require("./FrmMandapStallPermission.validation");

router.post(
  "/submit",
  // auth(),
  validate(frmMandapStallPermissionSchema),
  controller.submitMandapStallPermission
);

module.exports = router;
