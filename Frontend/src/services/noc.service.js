import {
  handleRtsFormSubmit,
  normalizeJsonPayload,
} from "./rtsApi.service.js";

export const NOC_API_ENDPOINTS = {
  mandapStall: "/api/FrmMandapStallPermission/submit",
  movieShooting: "/api/FrmMovieShootingPermission/submit",
  roadCutting: "/api/FrmRoadCuttingPermission/submit",
  treeBranchCutting: "/api/FrmTreeBranchCutting/submit",
};

export const NOC_SERVICE_IDS = {
  mandapStall: 932,
  movieShooting: 934,
  roadCutting: 931,
  treeBranchCutting: 933,
};

export const mapTreeBranchCuttingPayload = (values = {}, context = {}) => {
  const payload = normalizeJsonPayload(values, context);
  const count = Number(payload.treesToCut);
  if (Number.isInteger(count) && count > 0) {
    const names = [];
    const namesMr = [];
    for (let i = 1; i <= count; i++) {
      const treeName = String(payload[`treeName_${i}`] || "").trim();
      const treeNameMr = String(payload[`treeNameMr_${i}`] || "").trim();
      if (treeName) names.push(treeName);
      if (treeNameMr || treeName) namesMr.push(treeNameMr || treeName);
    }
    if (names.length > 0) {
      payload.treeNames = names.join("$");
    }
    if (namesMr.length > 0) {
      payload.treeNamesMr = namesMr.join("$");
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
