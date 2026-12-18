import axios from "axios";
import Swal from "sweetalert2";
import { scrollToField } from "@/validations/global.validation";

const BASE_URL = import.meta.env.VITE_BASE_URL || "";

export const PROPERTY_API_ENDPOINTS = {
  newAssessment: "/api/FrmNewTaxAssesment/submit",
  demolitionPermission: "/api/PropertyDemolitionPermission/submit",
  ownershipTransfer: "/api/PropertyOwnershipTransfer/submit",
  taxExemption: "/api/PropertyTaxExemption/submit",
  taxReassessment: "/api/PropertyTaxReassessment/submit",
  unoccupiedExemption: "/api/UnoccupiedPropertyTaxExemption/submit",
};

/**
 * Normalizes Formik values for Property JSON endpoints so numeric inputs are
 * transmitted as trimmed strings matching Backend Zod schemas while keeping
 * booleans and arrays intact.
 */
export const buildPropertyJsonPayload = (values = {}, context = {}) => {
  const payload = {};

  for (const [key, rawValue] of Object.entries(values)) {
    if (rawValue === undefined || rawValue === null) {
      payload[key] = "";
    } else if (typeof rawValue === "boolean" || Array.isArray(rawValue)) {
      payload[key] = rawValue;
    } else {
      payload[key] = String(rawValue).trim();
    }
  }

  if (context?.ulbId !== undefined && context?.ulbId !== null && String(context.ulbId).trim() !== "") {
    payload.ulbId = Number(context.ulbId);
  }

  return payload;
};

/**
 * Builds a multipart FormData payload for Property Ownership Transfer,
 * serializing scalar fields and attaching uploaded File instances cleanly.
 */
export const buildOwnershipTransferFormData = (values = {}, context = {}) => {
  const formData = new FormData();
  const normalized = {
    ...values,
    ...(context?.ulbId !== undefined && context?.ulbId !== null && String(context.ulbId).trim() !== ""
      ? { ulbId: String(Number(context.ulbId)) }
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

const getAuthToken = (explicitToken) =>
  explicitToken || sessionStorage.getItem("accessToken") || "";

const buildApiError = (error) => {
  const responseData = error?.response?.data;
  const message =
    responseData?.error ||
    responseData?.message ||
    error?.message ||
    "Failed to submit application. Please try again.";

  const apiError = new Error(message);
  apiError.status = error?.response?.status;
  apiError.field = responseData?.field;
  return apiError;
};

/**
 * Submits a Property module form to the Backend API with Bearer authentication
 * and single-retry access token refresh on 401 responses.
 */
export const submitPropertyApplication = async ({
  endpoint,
  payload,
  token,
  refreshAccessToken,
}) => {
  let activeToken = getAuthToken(token);

  if (!activeToken && typeof refreshAccessToken === "function") {
    activeToken = (await refreshAccessToken()) || "";
  }

  if (!activeToken) {
    throw new Error("Your session has expired or is missing. Please log in again.");
  }

  const executeRequest = (bearerToken) =>
    axios.post(`${BASE_URL}${endpoint}`, payload, {
      headers: {
        Authorization: `Bearer ${bearerToken}`,
      },
      withCredentials: true,
    });

  let response;
  try {
    response = await executeRequest(activeToken);
  } catch (error) {
    if (error?.response?.status === 401 && typeof refreshAccessToken === "function") {
      const refreshedToken = await refreshAccessToken();
      if (refreshedToken) {
        try {
          response = await executeRequest(refreshedToken);
        } catch (retryError) {
          throw buildApiError(retryError);
        }
      } else {
        throw buildApiError(error);
      }
    } else {
      throw buildApiError(error);
    }
  }

  const body = response?.data;
  if (!body?.ok) {
    const err = new Error(body?.error || body?.message || "Submission failed.");
    err.field = body?.field;
    throw err;
  }

  const serviceResult = body?.data || {};
  const repoResult = serviceResult?.data || {};

  return {
    message:
      serviceResult?.message ||
      body?.message ||
      "Application submitted successfully.",
    applicationNumber:
      repoResult?.applicationNumber || serviceResult?.applicationNumber || "",
    receivedAt: repoResult?.receivedAt || serviceResult?.receivedAt || "",
    raw: body,
  };
};

/**
 * Shared Formik submit helper for Property forms: submits via API, displays
 * application reference number on success + resets form, or maps backend field
 * errors and shows an alert on failure.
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
}) => {
  const { resetForm, setFieldError, setFieldTouched, setSubmitting } = formikHelpers || {};

  try {
    const context = { ulbId: user?.ulbId };
    const payload = isMultipart
      ? buildOwnershipTransferFormData(values, context)
      : buildPropertyJsonPayload(values, context);

    const result = await submitPropertyApplication({
      endpoint,
      payload,
      token,
      refreshAccessToken,
    });

    if (typeof onSuccess === "function") {
      await onSuccess(result);
    }

    await Swal.fire({
      icon: "success",
      title: "Application Submitted",
      text: result.applicationNumber
        ? `${result.message} Application No: ${result.applicationNumber}`
        : result.message,
      confirmButtonText: "OK",
    });

    if (typeof resetForm === "function") {
      resetForm();
    }
  } catch (error) {
    if (error?.field && typeof setFieldError === "function") {
      setFieldTouched?.(error.field, true, false);
      setFieldError(error.field, error.message);
      scrollToField(error.field);
    }

    await Swal.fire({
      icon: "error",
      title: "Submission Failed",
      text: error?.message || "Unable to submit application. Please try again.",
      confirmButtonText: "OK",
    });
  } finally {
    setSubmitting?.(false);
  }
};
