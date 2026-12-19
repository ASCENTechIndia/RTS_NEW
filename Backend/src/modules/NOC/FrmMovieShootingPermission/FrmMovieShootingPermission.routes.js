const express = require("express");
const router = express.Router();

const controller = require("./FrmMovieShootingPermission.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  frmMovieShootingPermissionSchema,
} = require("./FrmMovieShootingPermission.validation");

router.post(
  "/submit",
  auth(),
  validate(frmMovieShootingPermissionSchema),
  controller.submitMovieShootingPermission
);

module.exports = router;
