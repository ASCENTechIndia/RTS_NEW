const axios = require("axios");
const jwt = require("jsonwebtoken");
const { AppError } = require("../../libs/errors");
const { JWT_SECRET, JWT_REFRESH_SECRET } = require("../../config/env");
const {
  initializeCredentials,
  computeCrc32,
  simpleTripleDesDecrypt,
} = require("../../libs/tripleDesEncryption");
const {
  logIntegrateStep,
  logIntegrateWarn,
  logIntegrateError,
} = require("../../libs/integrateLogger");
const repo = require("./integrate.repo");

const MAHAONLINE_AUTH_SERVICE_URL =
  process.env.MAHAONLINE_AUTH_SERVICE_URL ||
  "https://aaplesarkar.mahaonline.gov.in/Dept_Authentication.asmx";

const ACCESS_TOKEN_EXPIRES_IN = "30m";
const REFRESH_TOKEN_EXPIRES_IN = "7d";

const XML_USER_FIELDS = [
  "Response",
  "UserID",
  "UsertypeName",
  "Username",
  "Password",
  "PasswordChanged",
  "IsActive",
  "VerifyStatus",
  "EmailID",
  "MobileNo",
  "Salutation",
  "FullName",
  "FullName_mr",
  "Age",
  "Gender",
  "UIDNO",
  "PANNo",
  "DOB",
  "AddrCareOf",
  "AddrCareOf_LL",
  "AddrBuilding",
  "AddrBuilding_LL",
  "AddrStreet",
  "AddrStreet_LL",
  "AddrLandmark",
  "AddrLandmark_LL",
  "AddrLocality",
  "AddrLocality_LL",
  "PinCode",
  "DistrictID",
  "TalukaID",
  "VillageID",
  "FatherFullName",
  "FatherFullName_mr",
  "Father_Salutation",
  "TrackId",
];

const SERVICE_ROUTE_MAP = {
  "5001": "/app/FrmNewPropertyTaxAssessment",
  "5002": "/app/FrmPropertyDemolitionPermission",
  "5003": "/app/FrmPropertyOwnershipTransfer",
  "5004": "/app/PropertyTaxReassessmentForm",
  "5005": "/app/FrmPropertyTaxExemptionForm",
  "5006": "/app/UnoccupiedPropertyTaxExemptionForm",
  "513": "/app/FrmDrainageConnection",
  "5008": "/app/FrmNewWaterConnection",
  "5009": "/app/PlumberEmpanelmentForm",
  "5010": "/app/WaterDisconnectionForm",
  "5011": "/app/WaterReconnectionForm",
  "5007": "/app/FrmMandapStallPermission",
  "5017": "/app/MovieShootingPermissionForm",
  "5015": "/app/FrmRoadCuttingPermissionForm",
  "5016": "/app/TreeFellingBranchCuttingForm",
  "5012": "/app/TradeLicenseForm",
  "5013": "/app/StorageLicenseForm",
  "5014": "/app/TradeLicenseModificationForm",
};

function escapeXml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function unescapeXml(value = "") {
  return String(value)
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCharCode(parseInt(hex, 16))
    )
    .replace(/&amp;/g, "&");
}

function extractXmlTagValue(xml, tagName) {
  const selfClosingRegex = new RegExp(
    `<(?:[a-zA-Z0-9_]+:)?${tagName}(?:\\s[^>]*)?\\s*/>`,
    "i"
  );
  const fullTagRegex = new RegExp(
    `<(?:[a-zA-Z0-9_]+:)?${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[a-zA-Z0-9_]+:)?${tagName}>`,
    "i"
  );

  const fullMatch = xml.match(fullTagRegex);
  if (fullMatch) {
    let raw = fullMatch[1];
    const cdataMatch = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
    if (cdataMatch) {
      raw = cdataMatch[1];
    }
    return unescapeXml(raw).trim();
  }

  if (selfClosingRegex.test(xml)) {
    return "";
  }

  return "";
}

function parseMahaOnlineXml(xmlData) {
  const resMessageMatch = String(xmlData || "").match(
    /<ResMessage(?:\s[^>]*)?>([\s\S]*?)<\/ResMessage>/i
  );
  if (!resMessageMatch || !resMessageMatch[1].trim()) {
    throw new AppError("Invalid or empty ResMessage in MahaOnline XML response.", 502);
  }

  const xmlError = extractXmlTagValue(xmlData, "error");
  if (xmlError) {
    throw new AppError(`MahaOnline error: ${xmlError}`, 400);
  }

  const parsed = {};
  const orderedValues = [];

  for (const field of XML_USER_FIELDS) {
    const val = extractXmlTagValue(xmlData, field);
    parsed[field] = val;
    orderedValues.push(val);
  }

  if (!parsed.UserID) {
    throw new AppError("MahaOnline XML response did not contain UserID.", 502);
  }

  return { parsed, orderedValues };
}

async function callGetParameterNewSoap(token, clientCode) {
  const soapEnvelope = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
               xmlns:xsd="http://www.w3.org/2001/XMLSchema"
               xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <GetParameterNew xmlns="http://tempuri.org/">
      <EncyKey>${escapeXml(token)}</EncyKey>
      <DeptCode>${escapeXml(clientCode)}</DeptCode>
    </GetParameterNew>
  </soap:Body>
</soap:Envelope>`;

  const response = await axios.post(MAHAONLINE_AUTH_SERVICE_URL, soapEnvelope, {
    headers: {
      "Content-Type": "text/xml; charset=utf-8",
      SOAPAction: '"http://tempuri.org/GetParameterNew"',
    },
    timeout: 30000,
  });

  return extractXmlTagValue(String(response.data || ""), "GetParameterNewResult");
}

function cleanOptionalParam(value) {
  if (value === undefined || value === null) return null;
  const trimmed = String(value).trim();
  return trimmed !== "" ? trimmed : null;
}

/**
 * Executes the complete FrmIntegrate.aspx.cs flow on the backend and returns
 * the target frontend route + auth/session state to land on next.
 */
async function processIntegrateFlow({
  str,
  ns,
  ULBID,
  ULBDistrict,
  reqtype,
  appid,
  traceId = null,
}) {
  logIntegrateStep("VALIDATE_PARAMS_START", "Validating integration parameters", {
    traceId,
    ns: ns ?? null,
    ULBID: ULBID ?? null,
    ULBDistrict: ULBDistrict ?? null,
    reqtype: reqtype ?? null,
    appid: appid ?? null,
  });

  const cleanStr = typeof str === "string" ? str.trim() : "";
  const cleanNs = cleanOptionalParam(ns);
  const cleanUlbId = cleanOptionalParam(ULBID);
  const cleanUlbDistrict = cleanOptionalParam(ULBDistrict);
  const cleanReqType = cleanOptionalParam(reqtype);
  const cleanAppId = cleanOptionalParam(appid);

  if (!cleanStr) {
    logIntegrateWarn("VALIDATE_PARAMS_FAILED", "Missing required 'str' parameter", {
      traceId,
      ULBID: cleanUlbId,
    });
    throw new AppError("Missing required 'str' parameter", 400);
  }

  if (!cleanUlbId) {
    logIntegrateWarn("VALIDATE_PARAMS_FAILED", "Missing required 'ULBID' parameter", {
      traceId,
    });
    throw new AppError("Missing required 'ULBID' parameter", 400);
  }

//   // Matches FrmIntegrate.aspx.cs ULBID == "19" redirect
//   if (cleanUlbId === "19") {
//     const redirectUrl =
//       `https://citizenservices.smkc.in/FrmIntegrate.aspx?str=${encodeURIComponent(cleanStr)}` +
//       `&ns=${encodeURIComponent(cleanNs || "")}` +
//       `&ULBID=${encodeURIComponent(cleanUlbId)}` +
//       `&ULBDistrict=${encodeURIComponent(cleanUlbDistrict || "")}`;

//     logIntegrateStep("EXTERNAL_REDIRECT", "Redirecting ULBID 19 to SMKC portal", {
//       traceId,
//       ULBID: cleanUlbId,
//       redirectUrl,
//     });

//     return {
//       isExternalRedirect: true,
//       redirectUrl,
//       nextRoute: null,
//     };
//   }

  logIntegrateStep("VALIDATE_PARAMS_SUCCESS", "Parameters validated", {
    traceId,
    str: cleanStr,
    ns: cleanNs,
    ULBID: cleanUlbId,
    ULBDistrict: cleanUlbDistrict,
    reqtype: cleanReqType,
    appid: cleanAppId,
    strLength: cleanStr.length,
  });

  // Step 1: Fetch MahaOnline credentials from aorts_mahaoncred_mas
  const credentials = await initializeCredentials(cleanUlbId);
  if (!credentials.found) {
    throw new AppError(
      `Credentials Not Found/Map For Given MAHAULBID: ${cleanUlbId}`,
      404
    );
  }
  if (!credentials.ulbId || Number.isNaN(Number(credentials.ulbId))) {
    throw new AppError(
      `Invalid ASCULBID mapped for MAHAULBID: ${cleanUlbId}`,
      500
    );
  }

  // Step 2: Decrypt incoming str using TripleDES-CBC (Zeros padding)
  logIntegrateStep("DECRYPT_STR_START", "Before SimpleTripleDesDecrypt", {
    traceId,
    mahaUlbId: cleanUlbId,
    ascUlbId: credentials.ulbId,
    str: cleanStr,
  });

  let decryptedStr;
  try {
    decryptedStr = simpleTripleDesDecrypt(
      cleanStr,
      credentials.encryptKey,
      credentials.encryptIv
    );
  } catch (err) {
    logIntegrateError("DECRYPT_STR_ERROR", "Failed to decrypt str token", err, {
      traceId,
      mahaUlbId: cleanUlbId,
      str: cleanStr,
    });
    throw new AppError("Failed to decrypt integration token.", 400);
  }

  logIntegrateStep("DECRYPT_STR_SUCCESS", "After SimpleTripleDesDecrypt", {
    traceId,
    decryptedStr,
    decryptedLength: decryptedStr.length,
  });

  // Step 3: Split decrypted str and validate CRC32 checksum
  const parts = decryptedStr.split("|");
  if (parts.length < 5) {
    logIntegrateWarn("CHECKSUM_INVALID_FORMAT", "Decrypted str has fewer than 5 parts", {
      traceId,
      partsCount: parts.length,
    });
    throw new AppError("Values Are Incorrect in Querystring.", 400);
  }

  const [usrId, usrTimeStamp, usrSession, clientCheckSum, strServiceCookie] = parts;
  const chkValueRawData = `${usrId}|${usrTimeStamp}|${usrSession}|${credentials.checkSumKey}|${strServiceCookie}`;
  const calculatedCheckSum = computeCrc32(chkValueRawData);

  logIntegrateStep("CHECKSUM_CALCULATED", "Calculated CRC32 checksum", {
    traceId,
    usrId,
    usrTimeStamp,
    usrSession,
    strServiceCookie,
    clientCheckSum: String(clientCheckSum).trim(),
    calculatedCheckSum,
    decryptedStr,
  });

  if (String(clientCheckSum).trim() !== calculatedCheckSum) {
    logIntegrateWarn("CHECKSUM_MISMATCH", "CRC32 checksum did not match", {
      traceId,
      clientCheckSum: String(clientCheckSum).trim(),
      calculatedCheckSum,
      decryptedStr,
    });
    throw new AppError("Checksum Not Matched.", 400);
  }

  logIntegrateStep("CHECKSUM_MATCHED", "CRC32 checksum verified", {
    traceId,
    usrId,
    clientCode: credentials.clientCode,
    clientCheckSum: String(clientCheckSum).trim(),
    calculatedCheckSum,
  });

  // Step 4: Call MahaOnline GetParameterNew SOAP service and decrypt XML response
  logIntegrateStep("SOAP_GET_PARAMETER_START", "Calling MahaOnline GetParameterNew", {
    traceId,
    endpoint: MAHAONLINE_AUTH_SERVICE_URL,
    clientCode: credentials.clientCode,
  });

  let encryptedXmlResponse;
  try {
    encryptedXmlResponse = await callGetParameterNewSoap(
      cleanStr,
      credentials.clientCode
    );
  } catch (err) {
    logIntegrateError(
      "SOAP_GET_PARAMETER_ERROR",
      "MahaOnline GetParameterNew SOAP call failed",
      err,
      { traceId, clientCode: credentials.clientCode }
    );
    throw new AppError("Failed to fetch user parameters from MahaOnline.", 502);
  }

  if (!encryptedXmlResponse) {
    logIntegrateWarn(
      "SOAP_GET_PARAMETER_EMPTY",
      "MahaOnline GetParameterNew returned empty result",
      { traceId }
    );
    throw new AppError("Empty response received from MahaOnline service.", 502);
  }

  logIntegrateStep("SOAP_GET_PARAMETER_SUCCESS", "Received encrypted XML from MahaOnline", {
    traceId,
    encryptedXmlLength: encryptedXmlResponse.length,
    encryptedXmlResponse,
  });

  let responseXml;
  try {
    responseXml = simpleTripleDesDecrypt(
      encryptedXmlResponse,
      credentials.encryptKey,
      credentials.encryptIv
    );
  } catch (err) {
    logIntegrateError(
      "DECRYPT_XML_ERROR",
      "Failed to decrypt GetParameterNew XML response",
      err,
      { traceId, encryptedXmlResponse }
    );
    throw new AppError("Failed to decrypt MahaOnline XML response.", 502);
  }

  logIntegrateStep("DECRYPT_XML_SUCCESS", "Decrypted MahaOnline XML response", {
    traceId,
    xmlLength: responseXml.length,
    xmlData: responseXml,
  });

  // Step 5: Call aorts_MahaOndata_Ins procedure
  logIntegrateStep("PROC_MAHAONDATA_START", "Calling aorts_MahaOndata_Ins", {
    traceId,
    ascUlbId: credentials.ulbId,
    mahaUlbId: cleanUlbId,
  });

  const dataInsertResult = await repo.insertMahaOnData({
    ulbId: credentials.ulbId,
    requestString: chkValueRawData,
    responseString: responseXml,
    trackId: 0,
    applicationId: "",
    serviceId: 0,
    methodName: "GetParameter",
    encryptedFinalString: decryptedStr,
    mahaUlbId: cleanUlbId,
    districtId: cleanUlbDistrict || 0,
  });

  if (Number(dataInsertResult.errorCode) !== 9999) {
    logIntegrateWarn("PROC_MAHAONDATA_FAILED", "aorts_MahaOndata_Ins returned error", {
      traceId,
      errorCode: dataInsertResult.errorCode,
      errorMsg: dataInsertResult.errorMsg,
    });
    throw new AppError(
      dataInsertResult.errorMsg || "Failed to log MahaOnline request data.",
      400
    );
  }

  logIntegrateStep("PROC_MAHAONDATA_SUCCESS", "aorts_MahaOndata_Ins succeeded", {
    traceId,
    errorCode: dataInsertResult.errorCode,
    errorMsg: dataInsertResult.errorMsg,
  });

  // Step 6: Parse XML user fields and call aorts_MahaOnUser_Ins
  const { parsed: xmlUser, orderedValues } = parseMahaOnlineXml(responseXml);
  const passToProcedure = [
    ...orderedValues,
    cleanUlbId,
    cleanUlbDistrict || "",
  ].join("$");

  logIntegrateStep("PROC_MAHAONUSER_START", "Calling aorts_MahaOnUser_Ins", {
    traceId,
    ascUlbId: credentials.ulbId,
    mahaUserId: xmlUser.UserID,
    trackId: xmlUser.TrackId,
    passToProcedure,
  });

  const userInsertResult = await repo.insertMahaOnUser({
    corpId: 10001,
    ulbId: credentials.ulbId,
    xmlString: passToProcedure,
  });

  if (Number(userInsertResult.errorCode) !== 9999) {
    logIntegrateWarn("PROC_MAHAONUSER_FAILED", "aorts_MahaOnUser_Ins returned error", {
      traceId,
      errorCode: userInsertResult.errorCode,
      errorMsg: userInsertResult.errorMsg,
    });
    throw new AppError(
      userInsertResult.errorMsg || "Failed to process MahaOnline user.",
      400
    );
  }

  const userType = String(userInsertResult.userType || "").trim().toUpperCase();
  const ascUlbId = Number(credentials.ulbId);
  const corpId = 10001;

  logIntegrateStep("PROC_MAHAONUSER_SUCCESS", "aorts_MahaOnUser_Ins succeeded", {
    traceId,
    userType,
    userUniqueId: userInsertResult.userUniqueId,
    userName: userInsertResult.userName,
  });

  // Step 7: Resolve target route & session payload
  let nextRoute = "/";
  let serviceDetails = null;
  let userPayload;
  let navigationState;

  if (userType === "C") {
    if (cleanReqType && cleanReqType.toLowerCase() === "appeal") {
      nextRoute = "/app/FrmAppeal";
    } else if (cleanNs) {
      serviceDetails = await repo.getServiceDetailsByMahaService({
        mahaServId: cleanNs,
        mahaUlbId: cleanUlbId,
      });

      const mappedServiceId = serviceDetails?.serviceId
        ? String(serviceDetails.serviceId)
        : null;
      nextRoute = (mappedServiceId && SERVICE_ROUTE_MAP[mappedServiceId]) || "/";

      logIntegrateStep("SERVICE_ROUTE_RESOLVED", "Resolved citizen target route", {
        traceId,
        ns: cleanNs,
        serviceId: serviceDetails?.serviceId ?? null,
        deptId: serviceDetails?.deptId ?? null,
        nextRoute,
      });
    }

    userPayload = {
      userId: userInsertResult.userUniqueId,
      username: userInsertResult.userName,
      fullName: userInsertResult.userFullName,
      ulbId: ascUlbId,
      corpId,
      lastLogin: userInsertResult.lastLogin,
      lastLogout: userInsertResult.lastLogout,
      trackId: xmlUser.TrackId,
      userIdMahaOnline: xmlUser.UserID,
      userType: "C",
      mahaUlbId: cleanUlbId,
      ulbDistrict: cleanUlbDistrict,
    };

    navigationState = {
      ulbId: ascUlbId,
      deptId: serviceDetails?.deptId ?? null,
      serviceId: serviceDetails?.serviceId ?? null,
      serviceName: serviceDetails?.serviceName || "",
      userId: userInsertResult.userUniqueId,
      trackId: xmlUser.TrackId,
      userIdMahaOnline: xmlUser.UserID,
      mahaServiceId: cleanNs,
      mahaUlbId: cleanUlbId,
      ulbDistrict: cleanUlbDistrict,
      appid: cleanAppId,
      reqtype: cleanReqType,
      user: userPayload,
    };
  } else {
    const infoParts = String(userInsertResult.strInfo || "").split("$");
    const [
      empCorpOrDeptId = "",
      empTrackId = xmlUser.TrackId,
      empMahaUserId = xmlUser.UserID,
      empType = "",
      empMahaUlbId = cleanUlbId,
      empDistrict = cleanUlbDistrict,
    ] = infoParts;

    nextRoute = "/app/DefaultEmp";

    userPayload = {
      userId: userInsertResult.userUniqueId,
      username: userInsertResult.userName,
      fullName: userInsertResult.userFullName,
      ulbId: ascUlbId,
      corpId: Number(empCorpOrDeptId || corpId),
      deptId: empCorpOrDeptId,
      lastLogin: userInsertResult.lastLogin,
      trackId: empTrackId,
      userIdMahaOnline: empMahaUserId,
      empType,
      userType,
      mahaUlbId: empMahaUlbId,
      ulbDistrict: empDistrict,
    };

    navigationState = {
      ulbId: ascUlbId,
      corpId: userPayload.corpId,
      deptId: empCorpOrDeptId,
      trackId: empTrackId,
      userIdMahaOnline: empMahaUserId,
      empType,
      mahaUlbId: empMahaUlbId,
      ulbDistrict: empDistrict,
      user: userPayload,
    };

    logIntegrateStep("EMPLOYEE_ROUTE_RESOLVED", "Resolved employee target route", {
      traceId,
      userType,
      nextRoute,
    });
  }

  const tokenPayload = {
    sub: userPayload.userId,
    name: userPayload.username,
    ulbId: userPayload.ulbId,
    corpId: userPayload.corpId,
    userType,
  };

  const token = jwt.sign(tokenPayload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });
  const refreshToken = jwt.sign(tokenPayload, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN,
  });

  logIntegrateStep("INTEGRATE_FLOW_COMPLETED", "Full integration flow completed", {
    traceId,
    userType,
    nextRoute,
    ulbId: ascUlbId,
    serviceId: serviceDetails?.serviceId ?? null,
  });

  return {
    isExternalRedirect: false,
    redirectUrl: null,
    nextRoute,
    navigationState,
    token,
    refreshToken,
    user: userPayload,
  };
}

module.exports = {
  processIntegrateFlow,
  fetchIntegrateParams: processIntegrateFlow,
};
