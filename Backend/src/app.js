// src/app.js
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const { NODE_ENV } = require("./config/env");
const errorMiddleware = require("./middlewares/error.middleware");
const { rateLimitMiddleware } = require("./middlewares/rateLimit.middleware");
const requestLogger = require("./middlewares/requestLogger.middleware");
const authRoutes = require("./modules/auth/auth.routes");
const adminRoutes = require("./modules/admin/admin.routes");
const healthRoutes = require("./routes/health.routes");
const path = require("path");


const app = express();

// trust proxy (important for rate-limit & IP)
app.set("trust proxy", 1);

// security & parsing
// app.use(cors({ origin: NODE_ENV === "production" ? ["https://yourdomain.com"] : "*", credentials: true }));
const allowedOrigins = [
  "https://rts.nagarkaryavalinewuat.com", 

  "http://localhost:5173"];



app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(requestLogger);
app.use(cookieParser());
app.use(helmet({ contentSecurityPolicy: false }));

// logging
if (NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

app.use("/pdf", express.static(path.join(__dirname, "../public/pdf")));

// health first (no rate limit)
app.use("/api", healthRoutes);

// global limiter
app.use(rateLimitMiddleware());

// root
app.get("/", (req, res) => res.send("API Running ✅"));

// routes
app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);


// Property
app.use("/api/FrmNewTaxAssesment", require("./modules/Property/FrmNewTaxAssesment/FrmNewTaxAssesment.route"));
app.use("/api/PropertyDemolitionPermission", require("./modules/Property/PropertyDemolitionPermission/PropertyDemolitionPermission.routes"));
app.use("/api/PropertyOwnershipTransfer", require("./modules/Property/PropertyOwnershipTransfer/PropertyOwnershipTransfer.routes"));
app.use("/api/PropertyTaxExemption", require("./modules/Property/PropertyTaxExemption/PropertyTaxExemption.routes"));
app.use("/api/PropertyTaxReassessment", require("./modules/Property/PropertyTaxReassessment/PropertyTaxReassessment.routes"));
app.use("/api/UnoccupiedPropertyTaxExemption", require("./modules/Property/UnoccupiedPropertyTaxExemption/UnoccupiedPropertyTaxExemption.routes"));

// Water
app.use("/api/NewWaterConnection", require("./modules/Water/NewWaterConnection/NewWaterConnection.routes"));
app.use("/api/WaterReconnection", require("./modules/Water/WaterReconnection/WaterReconnection.routes"));
app.use("/api/FrmWaterDisconnection", require("./modules/Water/FrmWaterDisconnection/FrmWaterDisconnection.routes"));

// NOC
app.use("/api/FrmRoadCuttingPermission", require("./modules/NOC/FrmRoadCuttingPermission/FrmRoadCuttingPermission.routes"));
app.use("/api/FrmMandapStallPermission", require("./modules/NOC/FrmMandapStallPermission/FrmMandapStallPermission.routes"));
app.use("/api/FrmTreeBranchCutting", require("./modules/NOC/FrmTreeBranchCutting/FrmTreeBranchCutting.routes"));
app.use("/api/PropertyDemolitionPermission", require("./modules/Property/PropertyDemolitionPermission/PropertyDemolitionPermission.routes"));
app.use("/api/PropertyOwnershipTransfer", require("./modules/Property/PropertyOwnershipTransfer/PropertyOwnershipTransfer.routes"));
app.use("/api/PropertyTaxExemption", require("./modules/Property/PropertyTaxExemption/PropertyTaxExemption.routes"));
app.use("/api/PropertyTaxReassessment", require("./modules/Property/PropertyTaxReassessment/PropertyTaxReassessment.routes"));
app.use("/api/UnoccupiedPropertyTaxExemption", require("./modules/Property/UnoccupiedPropertyTaxExemption/UnoccupiedPropertyTaxExemption.routes"));
app.use("api//FrmDrainageConnection", require("./modules/Water/FrmDrainageConnection/FrmDrainageConnection.route.js"))
// Water
app.use("/api/NewWaterConnection", require("./modules/Water/NewWaterConnection/NewWaterConnection.routes"));
app.use("/api/WaterReconnection", require("./modules/Water/WaterReconnection/WaterReconnection.routes"));
app.use("/api/FrmWaterDisconnection", require("./modules/Water/FrmWaterDisconnection/FrmWaterDisconnection.routes.js"))
app.use("/api/FrmDrainageConnection", require("./modules/Water/FrmDrainageConnection/FrmDrainageConnection.route.js"));
app.use("/api/FrmPlumberEmpanelment", require("./modules/Water/FrmPlumberEmpanelment/FrmPlumberEmpanelment.route.js"))
// NOC
app.use("/api/FrmRoadCuttingPermission", require("./modules/NOC/FrmRoadCuttingPermission/FrmRoadCuttingPermission.routes"));
app.use("/api/FrmMandapStallPermission", require("./modules/NOC/FrmMandapStallPermission/FrmMandapStallPermission.routes"));
app.use("/api/FrmTreeBranchCutting", require("./modules/NOC/FrmTreeBranchCutting/FrmTreeBranchCutting.routes"));

// Trade 
app.use("/api/FrmTradeLicense", require("./modules/Trade/FrmTradeLicense/FrmTradeLicense.route.js"))
app.use("/api/FrmTradeLicenseTransfer", require("./modules/Trade/FrmTradeLicenseTransfer/FrmTradeLicenseTransfer.route.js"))

app.use(errorMiddleware);

module.exports = app;