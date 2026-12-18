
import { submitNewAssessment } from "./property.service.js";

export const createNewAssessment = async (req, res, next) => {
  try {
    const result = await submitNewAssessment(req.body);

    return res.status(200).json({
      success: true,
      message: result.message,
      data: result.data,
    });
  } catch (error) {
    next(error);
  }
};
