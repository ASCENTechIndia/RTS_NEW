const express = require("express");
const router = express.Router();

const controller = require("./PropertyOwnershipTransfer.controller");
const auth = require("../../../middlewares/auth.middleware");
const upload = require("../../../middlewares/upload.middleware");
const validate = require("../../../middlewares/validate.middleware");
const {
  propertyOwnershipTransferSchema,
} = require("./PropertyOwnershipTransfer.validation");

const transferUpload = upload.fields([
  { name: "saleDeed", maxCount: 1 },
  { name: "tenementCertificate", maxCount: 1 },
  { name: "legalHeirCertificate", maxCount: 1 },
  { name: "deathCertificate", maxCount: 1 },
  { name: "giftDeed", maxCount: 1 },
  { name: "giftSupportingDocuments", maxCount: 1 },
  { name: "authorityOrder", maxCount: 1 },
  { name: "otherSupportingDocuments", maxCount: 1 },
  { name: "additionalDocuments", maxCount: 10 },
]);

router.post(
  "/submit",
  auth(),
  transferUpload,
  validate(propertyOwnershipTransferSchema),
  controller.submitPropertyOwnershipTransfer
);

module.exports = router;
