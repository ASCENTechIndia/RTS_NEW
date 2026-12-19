const express = require("express");
const router = express.Router();

const controller = require("./FrmRoadCuttingPermission.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  frmRoadCuttingPermissionSchema,
} = require("./FrmRoadCuttingPermission.validation");

router.post(
  "/submit",
  // auth(),
  validate(frmRoadCuttingPermissionSchema),
  controller.submitRoadCuttingPermission
);

module.exports = router;
