const asyncHandler = require("../../libs/asyncHandler");
const { ok } = require("../../libs/response");
const {
  logIntegrateStep,
  logIntegrateError,
} = require("../../libs/integrateLogger");
const service = require("./integrate.service");

const fetchIntegrateParams = asyncHandler(async (req, res) => {
  const traceId = req.id ? String(req.id) : `${Date.now()}`;
  const source = {
    ...(req.body || {}),
  };

  const strValue = typeof source.str === "string" ? source.str.trim() : "";
  const ulbIdValue = source.ULBID ?? source.ulbId ?? source.ulbid ?? null;
  const ulbDistrictValue =
    source.ULBDistrict ?? source.ulbDistrict ?? source.ulbdistrict ?? null;

  logIntegrateStep("REQUEST_RECEIVED", "Incoming integration request received", {
    traceId,
    method: req.method,
    url: req.originalUrl || req.url,
    ip: req.ip || req.socket?.remoteAddress || null,
    str: strValue || null,
    ns: source.ns ?? null,
    ULBID: ulbIdValue,
    ULBDistrict: ulbDistrictValue,
    reqtype: source.reqtype ?? null,
    appid: source.appid ?? null,
    strLength: strValue.length,
  });

  try {
    const data = await service.processIntegrateFlow({
      str: source.str,
      ns: source.ns,
      ULBID: ulbIdValue,
      ULBDistrict: ulbDistrictValue,
      reqtype: source.reqtype,
      appid: source.appid,
      traceId,
    });

    logIntegrateStep("RESPONSE_SENT", "Integration flow response returned", {
      traceId,
      isExternalRedirect: data.isExternalRedirect,
      nextRoute: data.nextRoute,
      redirectUrl: data.redirectUrl,
    });

    return ok(res, data, "Integration processed successfully");
  } catch (error) {
    logIntegrateError(
      "CONTROLLER_ERROR",
      "Integration request failed in controller",
      error,
      {
        traceId,
        ns: source.ns ?? null,
        ULBID: ulbIdValue,
        ULBDistrict: ulbDistrictValue,
      }
    );
    throw error;
  }
});

module.exports = {
  fetchIntegrateParams,
};
