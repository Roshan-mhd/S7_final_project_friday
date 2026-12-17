import { API_PATHS, BASE_URL } from "../Utils/apiPaths";
import axiosInstance from "../Utils/axiosinstance";

const getDashboard = async () => {
  try {
    const response = await axiosInstance.get(API_PATHS.PROGRESS.GET_DASHBOARD);

    return response.data.data;
  } catch (error) {
    throw error.response?.data || { message: "failed to fetch dashboard data" };
  }
};

const getQuizPerformance = async () => {
  try {
    const response = await axiosInstance.get(
      API_PATHS.PROGRESS.GET_QUIZ_PERFORMANCE,
    );

    return response.data;
  } catch (error) {
    throw (
      error.response?.data || { message: "failed to fetch quiz performance" }
    );
  }
};

const recordActiveTime = async (seconds, { keepalive = false, token } = {}) => {
  if (!keepalive) {
    try {
      await axiosInstance.post(API_PATHS.PROGRESS.RECORD_ACTIVE_TIME, {
        seconds,
      });
      return;
    } catch (error) {
      throw error.response?.data || { message: "Failed to save active time" };
    }
  }

  const response = await fetch(
    `${BASE_URL}${API_PATHS.PROGRESS.RECORD_ACTIVE_TIME}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token || localStorage.getItem("token") || ""}`,
      },
      body: JSON.stringify({ seconds }),
      keepalive: true,
    },
  );
  if (!response.ok) {
    throw new Error(`Failed to save active time (HTTP ${response.status}).`);
  }
};

export default { getDashboard, getQuizPerformance, recordActiveTime };
