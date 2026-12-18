
import { logNewAssessment } from "./property.repo.js";

export const submitNewAssessment = async (payload) => {
  try {
    const result = await logNewAssessment(payload);

    return {
      success: true,
      message: result.message,
      data: null,
    };
  } catch (error) {
    console.error("Property Service Error:", error.message);
    throw error;
  }
};
