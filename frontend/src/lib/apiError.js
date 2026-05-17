export function getApiErrorMessage(error, fallback = "Something went wrong") {
  const data = error?.response?.data;

  if (data?.message) return data.message;
  if (data?.error) return data.error;

  if (error?.code === "ERR_NETWORK") {
    return "Cannot reach the server. Make sure the backend is running on port 3000.";
  }

  return fallback;
}
