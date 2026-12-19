import {
  handleRtsFormSubmit,
  normalizeJsonPayload,
} from "./rtsApi.service.js";

export const NOC_API_ENDPOINTS = {
  mandapStall: "/api/FrmMandapStallPermission/submit",
  roadCutting: "/api/FrmRoadCuttingPermission/submit",
  treeBranchCutting: "/api/FrmTreeBranchCutting/submit",
};

export const NOC_SERVICE_IDS = {
  mandapStall: 5007,
  roadCutting: 5015,
  treeBranchCutting: 5016,
};

export const mapTreeBranchCuttingPayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  const count = Number(payload.treesToCut);
  if (Number.isInteger(count) && count > 0) {
    const names = [];
    for (let i = 1; i <= count; i++) {
      const treeName = String(payload[`treeName_${i}`] || "").trim();
      if (treeName) names.push(treeName);
    }
    if (names.length > 0) {
      payload.treeNames = names.join("$");
    }
  }
  return payload;
};

const NOC_PAYLOAD_MAPPERS = {
  treeBranchCutting: mapTreeBranchCuttingPayload,
};

/**
 * Shared Formik submit helper for NOC forms.
 */
export const handleNocFormSubmit = async ({
  formKey,
  values,
  formikHelpers,
  token,
  refreshAccessToken,
  user,
  onSuccess,
}) =>
  handleRtsFormSubmit({
    endpoint: NOC_API_ENDPOINTS[formKey],
    serviceId: NOC_SERVICE_IDS[formKey],
    values,
    formikHelpers,
    mapPayload: NOC_PAYLOAD_MAPPERS[formKey],
    token,
    refreshAccessToken,
    user,
    requireAuth: true,
    onSuccess,
  });
