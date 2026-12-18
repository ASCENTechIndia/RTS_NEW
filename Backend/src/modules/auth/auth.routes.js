
import express from "express";
import * as controller from "./auth.controller.js";
import isValidToken from "./isValidToken.js";
import auth from "../../middlewares/auth.middleware.js";

const router = express.Router();

router.post("/validate-token", isValidToken);
router.post("/register", controller.registerUser);
router.post("/login-proc", controller.loginProc);
router.post("/send-login-otp", controller.sendLoginOtp);
router.post("/login-otp", controller.loginWithOtp);
router.post(
  "/forgot-password-details",
  controller.getForgotPasswordDetails
);
router.post("/change-password", controller.changePassword);
router.get("/me", isValidToken, controller.me);
router.post(
  "/citizen-details",
  controller.getCitizenDetailsByMobile
);
router.post(
  "/employee-login",
  controller.employeeLoginController
);
router.post("/refresh-token", controller.refreshToken);

export default router;
