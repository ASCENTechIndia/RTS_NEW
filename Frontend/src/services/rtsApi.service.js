import axios from "axios";
import Swal from "sweetalert2";
import { scrollToField } from "../validations/global.validation.js";

export const BASE_URL = import.meta.env?.VITE_BASE_URL || "";

const DEVANAGARI_DIGITS_MAP = {
  "०": "0",
  "१": "1",
  "२": "2",
  "३": "3",
  "४": "4",
  "५": "5",
  "६": "6",
  "७": "7",
  "८": "8",
  "९": "9",
};

export const normalizeDigits = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).replace(/[०-९]/g, (d) => DEVANAGARI_DIGITS_MAP[d] ?? d);
};

export const toTrimmedString = (value) =>
  value === undefined || value === null ? "" : String(value).trim();

/**
 * Resolves a string or numeric selection using a case-insensitive lookup map.
 */
export const mapLookupCode = (value, lookupMap, fallback = "") => {
  const raw = normalizeDigits(value).trim();
  if (!raw) return fallback;
  const num = Number(raw);
  if (Number.isInteger(num) && num > 0) return num;
  return lookupMap[raw.toUpperCase()] ?? fallback;
};

/**
 * Joins numbered Formik dynamic fields (e.g. partnerName_1..N) using `$`.
 */
export const joinNumberedFields = (values = {}, prefix, count) => {
  const total = Number(normalizeDigits(count));
  if (!Number.isInteger(total) || total <= 0) return "";
  const items = [];
  for (let i = 1; i <= total; i++) {
    const val = toTrimmedString(values[`${prefix}${i}`]);
    if (val) items.push(val);
  }
  return items.join("$");
};

/**
 * Injects standard portal context fields (`ulbId`, `corpId`, `userId`,
 * `serviceId`) onto normalized payloads without clobbering explicit values.
 */
export const attachPortalContext = (payload = {}, context = {}) => {
  const next = { ...payload };

  if (
    context?.ulbId !== undefined &&
    context?.ulbId !== null &&
    String(context.ulbId).trim() !== ""
  ) {
    next.ulbId = Number(context.ulbId);
  } else if (next.ulbId === undefined || next.ulbId === "") {
    next.ulbId = 3;
  }

  if (
    context?.corpId !== undefined &&
    context?.corpId !== null &&
    String(context.corpId).trim() !== ""
  ) {
    next.corpId = Number(context.corpId);
  } else if (next.corpId === undefined || next.corpId === "") {
    next.corpId = 0;
  }

  if (
    context?.userId !== undefined &&
    context?.userId !== null &&
    String(context.userId).trim() !== ""
  ) {
    next.userId = Number.isFinite(Number(context.userId))
      ? Number(context.userId)
      : String(context.userId).trim();
  }

  if (
    context?.serviceId !== undefined &&
    context?.serviceId !== null &&
    String(context.serviceId).trim() !== ""
  ) {
    next.serviceId = Number(context.serviceId);
  }

  return next;
};

/**
 * Normalizes Formik values for JSON API endpoints: trims strings, preserves
 * booleans and primitive arrays, strips raw File/FileList values (which belong
 * on multipart FormData requests), and attaches portal context.
 */
export const normalizeJsonPayload = (values = {}, context = {}) => {
  const payload = {};

  for (const [key, rawValue] of Object.entries(values)) {
    if (rawValue === undefined || rawValue === null) {
      payload[key] = "";
    } else if (typeof File !== "undefined" && rawValue instanceof File) {
      continue;
    } else if (typeof rawValue === "boolean") {
      payload[key] = rawValue;
    } else if (Array.isArray(rawValue)) {
      const hasFile =
        typeof File !== "undefined" && rawValue.some((item) => item instanceof File);
      if (hasFile) continue;
      payload[key] = rawValue.map((item) =>
        item === undefined || item === null ? "" : String(item).trim()
      );
    } else {
      payload[key] = String(rawValue).trim();
    }
  }

  return attachPortalContext(payload, context);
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
 * Submits a JSON or FormData RTS application payload to Backend with optional
 * Bearer authentication and single-retry access token refresh on 401.
 */
export const submitRtsApplication = async ({
  endpoint,
  payload,
  token,
  refreshAccessToken,
  requireAuth = true,
}) => {
  let activeToken = getAuthToken(token);

  if (!activeToken && typeof refreshAccessToken === "function") {
    activeToken = (await refreshAccessToken()) || "";
  }

  if (!activeToken && requireAuth) {
    throw new Error("Your session has expired or is missing. Please log in again.");
  }

  const loggedPayload =
    typeof FormData !== "undefined" && payload instanceof FormData
      ? Object.fromEntries(
          Array.from(payload.entries()).map(([k, v]) => [
            k,
            typeof File !== "undefined" && v instanceof File ? `[File: ${v.name}]` : v,
          ])
        )
      : payload;
  console.log(`[RTS Submit Request] POST ${endpoint}`, loggedPayload);

  const executeRequest = (bearerToken) =>
    axios.post(`${BASE_URL}${endpoint}`, payload, {
      headers: bearerToken ? { Authorization: `Bearer ${bearerToken}` } : {},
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
    applicationId:
      repoResult?.applicationId ?? serviceResult?.applicationId ?? null,
    receivedAt: repoResult?.receivedAt || serviceResult?.receivedAt || "",
    raw: body,
  };
};

/**
 * Shared Formik submission handler across RTS forms: builds payload, calls
 * API, surfaces reference number + resets form on success, or highlights the
 * offending field on validation/procedure errors.
 */
export const handleRtsFormSubmit = async ({
  endpoint,
  values,
  formikHelpers,
  mapPayload,
  token,
  refreshAccessToken,
  user,
  serviceId,
  requireAuth = true,
  onSuccess,
}) => {
  const { resetForm, setFieldError, setFieldTouched, setSubmitting } =
    formikHelpers || {};

  try {
    const context = {
      ulbId: user?.ulbId,
      corpId: user?.corpId,
      userId: user?.userId,
      serviceId,
    };

    const payload =
      typeof mapPayload === "function"
        ? mapPayload(values, context)
        : normalizeJsonPayload(values, context);

    const result = await submitRtsApplication({
      endpoint,
      payload,
      token,
      refreshAccessToken,
      requireAuth,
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
