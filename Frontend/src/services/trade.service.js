import {
  handleRtsFormSubmit,
  joinNumberedFields,
  mapLookupCode,
  normalizeDigits,
  normalizeJsonPayload,
} from "./rtsApi.service.js";

export const TRADE_API_ENDPOINTS = {
  tradeLicense: "/api/FrmTradeLicense/submit",
  tradeLicenseTransfer: "/api/FrmTradeLicenseTransfer/submit",
};

export const TRADE_SERVICE_IDS = {
  tradeLicense: 5012,
  tradeLicenseTransfer: 5018,
};

const APP_TYPE_MAP = {
  "NEW TRADE LICENSE": 1,
  "RENEWAL OF TRADE LICENSE": 2,
};

const TRANSFER_TYPE_MAP = {
  "BY INHERITANCE": 1,
  "BY TRANSFER": 2,
};

const GENDER_MAP = {
  MALE: 1,
  M: 1,
  FEMALE: 2,
  F: 2,
  OTHER: 3,
  O: 3,
};

const BUSINESS_TYPE_MAP = {
  PROPRIETORSHIP: 1,
  PROPRIETOR: 1,
  PARTNERSHIP: 2,
  COMPANY: 3,
  OTHER: 4,
};

const SPACE_TYPE_MAP = {
  SHED: 1,
  SHOP: 2,
  GODOWN: 3,
  OTHER: 4,
};

export const mapTradeLicensePayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  const parsedCount = Number(normalizeDigits(payload.numberOfPartners));
  const partnerCount =
    Number.isInteger(parsedCount) && parsedCount > 0 ? parsedCount : 0;

  return {
    ...payload,
    appNo: payload.applicationNumber,
    appType: mapLookupCode(payload.applicationType, APP_TYPE_MAP),
    idNumber: normalizeDigits(payload.applicantAadhaar).trim(),
    gender: mapLookupCode(payload.gender, GENDER_MAP),
    mobileNumber: normalizeDigits(payload.mobileNumber).trim(),
    businessDetails: payload.businessNature,
    businessDetailsMr: payload.businessNatureMr,
    businessType: mapLookupCode(payload.businessType, BUSINESS_TYPE_MAP),
    otherBusinessType: payload.businessTypeOther,
    spaceType: mapLookupCode(payload.spaceType, SPACE_TYPE_MAP),
    otherSpaceType: payload.spaceTypeOther,
    propertyTaxNo: payload.propertyTaxNumber,
    premisesAddress: payload.businessPremisesAddress,
    premisesAddressMr: payload.businessPremisesAddressMr,
    partnerCount,
    partnerNames: joinNumberedFields(payload, "partnerName_", partnerCount),
    partnerIds: joinNumberedFields(payload, "partnerAadhaar_", partnerCount),
    partnerNamesMr: joinNumberedFields(payload, "partnerNameMr_", partnerCount),
    existingLicenseNo: payload.existingLicenseNumber,
    existingExpiryDate: payload.existingLicenseExpiryDate,
  };
};

export const mapTradeLicenseTransferPayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  const parsedCount = Number(normalizeDigits(payload.numberOfPartners));
  const partnerCount =
    Number.isInteger(parsedCount) && parsedCount > 0 ? parsedCount : 0;

  return {
    ...payload,
    appNo: payload.applicationNumber,
    transferType: mapLookupCode(payload.transferType, TRANSFER_TYPE_MAP),
    licenseNo: payload.tradeLicenseNumber,
    oldHolderName: payload.oldLicenseHolderName,
    idNumber: normalizeDigits(payload.applicantAadhaar).trim(),
    gender: mapLookupCode(payload.gender, GENDER_MAP),
    address: payload.applicantAddress,
    addressMr: payload.applicantAddressMr,
    mobileNumber: normalizeDigits(payload.mobileNumber).trim(),
    partnerCount,
    partnerNames: joinNumberedFields(payload, "partnerName_", partnerCount),
    partnerAadhaars: joinNumberedFields(payload, "partnerAadhaar_", partnerCount),
  };
};

const TRADE_PAYLOAD_MAPPERS = {
  tradeLicense: mapTradeLicensePayload,
  tradeLicenseTransfer: mapTradeLicenseTransferPayload,
};

/**
 * Shared Formik submit helper for Trade License forms.
 */
export const handleTradeFormSubmit = async ({
  formKey,
  values,
  formikHelpers,
  token,
  refreshAccessToken,
  user,
  onSuccess,
}) =>
  handleRtsFormSubmit({
    endpoint: TRADE_API_ENDPOINTS[formKey],
    serviceId: TRADE_SERVICE_IDS[formKey],
    values,
    formikHelpers,
    mapPayload: TRADE_PAYLOAD_MAPPERS[formKey],
    token,
    refreshAccessToken,
    user,
    requireAuth: false,
    onSuccess,
  });
