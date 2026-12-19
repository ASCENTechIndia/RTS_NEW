import {
  handleRtsFormSubmit,
  normalizeDigits,
  normalizeJsonPayload,
  toTrimmedString,
} from "./rtsApi.service.js";

export const WATER_API_ENDPOINTS = {
  newWaterConnection: "/api/NewWaterConnection/submit",
  plumberEmpanelment: "/api/FrmPlumberEmpanelment/submit",
  waterDisconnection: "/api/FrmWaterDisconnection/submit",
  waterReconnection: "/api/WaterReconnection/submit",
  drainageConnection: "/api/FrmDrainageConnection/submit",
};

export const WATER_SERVICE_IDS = {
  newWaterConnection: 5008,
  plumberEmpanelment: 5009,
  waterDisconnection: 5010,
  waterReconnection: 5011,
  drainageConnection: 513,
};

const WATER_AUTH_REQUIRED = {
  newWaterConnection: true,
  plumberEmpanelment: false,
  waterDisconnection: false,
  waterReconnection: true,
  drainageConnection: false,
};

const fillMarathiFallback = (payload, enKey, mrKey) => {
  if (!toTrimmedString(payload[mrKey]) && toTrimmedString(payload[enKey])) {
    payload[mrKey] = toTrimmedString(payload[enKey]);
  }
};

export const mapNewWaterConnectionPayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  const rawId = normalizeDigits(payload.ownerAadhaar).trim();
  payload.identificationType = /^\d{12}$/.test(rawId)
    ? "AADHAAR"
    : "MAHASARATHI";
  fillMarathiFallback(payload, "ownerName", "ownerNameMr");
  fillMarathiFallback(payload, "propertyAddress", "propertyAddressMr");
  return payload;
};

export const mapWaterWithMarathiFallback = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  fillMarathiFallback(payload, "ownerName", "ownerNameMr");
  fillMarathiFallback(payload, "propertyAddress", "propertyAddressMr");
  return payload;
};

export const mapDrainageConnectionPayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  return {
    ...payload,
    aadhaarNumber: normalizeDigits(payload.ownerAadhaar).trim(),
    mobileNumber: normalizeDigits(payload.mobile).trim(),
    address: payload.drainageAddress,
    addressMr: payload.drainageAddressMr,
    diameter: normalizeDigits(payload.connectionDiameter).trim(),
    declaration: payload.declarationAccepted,
  };
};

export const mapPlumberEmpanelmentPayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  const rawId = normalizeDigits(payload.aadhaarOrMahaSarathi).trim();
  const idType = /^\d{12}$/.test(rawId) ? 1 : 2;
  return {
    ...payload,
    idType,
    aadhaarMsid: toTrimmedString(payload.aadhaarOrMahaSarathi),
    applicantName: payload.applicantFullName,
    applicantNameMr: payload.applicantFullNameMr,
    mobileNumber: normalizeDigits(payload.mobileNumber).trim(),
    aadhaarMobile: normalizeDigits(payload.aadhaarLinkedMobile).trim(),
    otpReferenceNumber: normalizeDigits(payload.otp).trim(),
    declarationAccepted: payload.applicantAcceptance,
    signature: payload.applicantSignature,
    signatureMr: payload.applicantSignatureMr,
  };
};

const WATER_PAYLOAD_MAPPERS = {
  newWaterConnection: mapNewWaterConnectionPayload,
  waterDisconnection: mapWaterWithMarathiFallback,
  waterReconnection: mapWaterWithMarathiFallback,
  drainageConnection: mapDrainageConnectionPayload,
  plumberEmpanelment: mapPlumberEmpanelmentPayload,
};

/**
 * Shared Formik submit helper for Water and Sewerage/Drainage forms.
 */
export const handleWaterFormSubmit = async ({
  formKey,
  values,
  formikHelpers,
  token,
  refreshAccessToken,
  user,
  onSuccess,
}) =>
  handleRtsFormSubmit({
    endpoint: WATER_API_ENDPOINTS[formKey],
    serviceId: WATER_SERVICE_IDS[formKey],
    values,
    formikHelpers,
    mapPayload: WATER_PAYLOAD_MAPPERS[formKey],
    token,
    refreshAccessToken,
    user,
    requireAuth: WATER_AUTH_REQUIRED[formKey] ?? true,
    onSuccess,
  });
