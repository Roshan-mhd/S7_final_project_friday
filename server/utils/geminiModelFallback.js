export const PRIMARY_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";

const isModelUnavailable = (error) => {
  const status = Number(error?.status ?? error?.statusCode);
  return status === 404 || status === 503;
};

export const generateContentWithFallback = async (models, request) => {
  try {
    return await models.generateContent({
      ...request,
      model: PRIMARY_GEMINI_MODEL,
    });
  } catch (error) {
    if (!isModelUnavailable(error)) {
      throw error;
    }

    console.warn(
      `${PRIMARY_GEMINI_MODEL} is unavailable; retrying with ${FALLBACK_GEMINI_MODEL}.`,
    );
    return models.generateContent({
      ...request,
      model: FALLBACK_GEMINI_MODEL,
    });
  }
};
