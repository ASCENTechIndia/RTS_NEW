const { z } = require("zod");

const optionalText = z.string().max(5000).optional().default("");

const requiredText = (fieldName, maxLength = 5000) =>
  z
    .string()
    .trim()
    .min(1, `${fieldName} is required`)
    .max(maxLength, `${fieldName} is too long`);

function extractTreeNames(data) {
  if (Array.isArray(data.treeNames)) {
    return data.treeNames.map((n) => String(n || "").trim());
  }
  if (typeof data.treeNames === "string" && data.treeNames.trim()) {
    return data.treeNames.split("$").map((n) => n.trim());
  }
  const count = Number(data.treesToCut);
  if (!Number.isInteger(count) || count <= 0) return [];
  const names = [];
  for (let i = 1; i <= count; i++) {
    names.push(String(data[`treeName_${i}`] || "").trim());
  }
  return names;
}

const frmTreeBranchCuttingSchema = z
  .object({
    // Application Details
    applicationNumber: optionalText,
    applicationNumberMr: optionalText,
    applicationDate: optionalText,
    applicationDateMr: optionalText,
    ulbName: optionalText,
    ulbNameMr: optionalText,

    // A. Applicant Details
    applicantAadhaar: requiredText("Aadhaar / MahaSarathi ID", 100),
    applicantAadhaarMr: optionalText,
    mobile: z
      .string()
      .regex(/^\d{10}$/, "Mobile number must contain exactly 10 digits"),
    mobileMr: optionalText,
    email: z
      .union([
        z.literal(""),
        z.string().email("Please enter a valid email address"),
      ])
      .optional()
      .default(""),
    emailMr: optionalText,

    // B. Tree Details
    treeLocation: requiredText("Location of Trees"),
    treeLocationMr: optionalText,
    treeType: requiredText("Tree Type", 200),
    treeTypeMr: optionalText,
    totalTrees: z.union([z.string(), z.number()]).refine(
      (val) => Number(val) > 0,
      { message: "Total number of trees must be greater than zero" }
    ),
    totalTreesMr: optionalText,
    treesToCut: z.union([z.string(), z.number()]).refine(
      (val) => Number(val) > 0,
      {
        message:
          "Number of trees to be cut / pruned must be greater than zero",
      }
    ),
    treesToCutMr: optionalText,
    reasonForCutting: requiredText("Reason for Tree Felling / Pruning"),
    reasonForCuttingMr: optionalText,
  })
  .passthrough()
  .superRefine((data, ctx) => {
    const total = Number(data.totalTrees);
    const toCut = Number(data.treesToCut);

    if (Number.isFinite(total) && Number.isFinite(toCut) && toCut > total) {
      ctx.addIssue({
        code: "custom",
        path: ["treesToCut"],
        message: "Trees to be cut cannot exceed total trees",
      });
      return;
    }

    const names = extractTreeNames(data);
    if (names.length !== toCut) {
      ctx.addIssue({
        code: "custom",
        path: ["treeNames"],
        message:
          "Number of tree names must match number of trees to be cut / pruned",
      });
      return;
    }

    names.forEach((name, idx) => {
      if (!name) {
        ctx.addIssue({
          code: "custom",
          path: [`treeName_${idx + 1}`],
          message: `Tree name ${idx + 1} cannot be blank`,
        });
      }
    });
  });

module.exports = {
  frmTreeBranchCuttingSchema,
};
