const express = require("express");
const router = express.Router();

const controller = require("./PropertyDemolitionPermission.controller");
const auth = require("../../../middlewares/auth.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  propertyDemolitionPermissionSchema,
} = require("./PropertyDemolitionPermission.validation");

router.post(
  "/submit",
  // auth(),
  validate(propertyDemolitionPermissionSchema),
  controller.submitPropertyDemolitionPermission
);

module.exports = router;
