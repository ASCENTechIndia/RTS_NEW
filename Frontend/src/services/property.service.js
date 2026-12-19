import {
  attachPortalContext,
  handleRtsFormSubmit,
  normalizeJsonPayload,
  submitRtsApplication,
} from "./rtsApi.service.js";

export const PROPERTY_API_ENDPOINTS = {
  newAssessment: "/api/FrmNewTaxAssesment/submit",
  demolitionPermission: "/api/PropertyDemolitionPermission/submit",
  ownershipTransfer: "/api/PropertyOwnershipTransfer/submit",
  taxExemption: "/api/PropertyTaxExemption/submit",
  taxReassessment: "/api/PropertyTaxReassessment/submit",
  unoccupiedExemption: "/api/UnoccupiedPropertyTaxExemption/submit",
};

const PROPERTY_ENDPOINT_SERVICE_IDS = {
  [PROPERTY_API_ENDPOINTS.newAssessment]: 5001,
  [PROPERTY_API_ENDPOINTS.demolitionPermission]: 5002,
  [PROPERTY_API_ENDPOINTS.ownershipTransfer]: 5003,
  [PROPERTY_API_ENDPOINTS.taxReassessment]: 5004,
  [PROPERTY_API_ENDPOINTS.taxExemption]: 5005,
  [PROPERTY_API_ENDPOINTS.unoccupiedExemption]: 5006,
};

/**
 * Normalizes Formik values for Property JSON endpoints and attaches portal context.
 */
export const buildPropertyJsonPayload = (values = {}, context = {}) =>
  normalizeJsonPayload(values, context);

/**
 * Builds a multipart FormData payload for Property Ownership Transfer,
 * serializing scalar fields and attaching uploaded File instances cleanly.
 */
export const buildOwnershipTransferFormData = (values = {}, context = {}) => {
  const formData = new FormData();
  const portalContext = attachPortalContext({}, context);
  const normalized = {
    ...values,
    ulbId: String(portalContext.ulbId),
    corpId: String(portalContext.corpId),
    ...(portalContext.userId !== undefined
      ? { userId: String(portalContext.userId) }
      : {}),
    ...(portalContext.serviceId !== undefined
      ? { serviceId: String(portalContext.serviceId) }
      : {}),
  };

  for (const [key, value] of Object.entries(normalized)) {
    if (value === undefined || value === null) {
      continue;
    }

    if (typeof File !== "undefined" && value instanceof File) {
      formData.append(key, value);
      continue;
    }

    if (Array.isArray(value)) {
      value.forEach((item) => {
        if (typeof File !== "undefined" && item instanceof File) {
          formData.append(key, item);
        } else if (item !== undefined && item !== null) {
          formData.append(key, String(item).trim());
        }
      });
      continue;
    }

    if (typeof value === "boolean") {
      formData.append(key, value ? "true" : "false");
      continue;
    }

    formData.append(key, String(value).trim());
  }

  return formData;
};

/**
 * Submits a Property module form using the shared RTS API client.
 */
export const submitPropertyApplication = async ({
  endpoint,
  payload,
  token,
  refreshAccessToken,
}) =>
  submitRtsApplication({
    endpoint,
    payload,
    token,
    refreshAccessToken,
    requireAuth: true,
  });

/**
 * Shared Formik submit helper for Property forms.
 */
export const handlePropertyFormSubmit = async ({
  endpoint,
  values,
  formikHelpers,
  isMultipart = false,
  token,
  refreshAccessToken,
  user,
  onSuccess,
}) =>
  handleRtsFormSubmit({
    endpoint,
    values,
    formikHelpers,
    serviceId: PROPERTY_ENDPOINT_SERVICE_IDS[endpoint],
    mapPayload: isMultipart
      ? buildOwnershipTransferFormData
      : buildPropertyJsonPayload,
    token,
    refreshAccessToken,
    user,
    requireAuth: true,
    onSuccess,
  });
