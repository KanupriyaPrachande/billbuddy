export async function extractBill({ idToken, bill, warranty, serialPhoto }) {
  const formData = new FormData();
  formData.append("bill", bill);
  if (warranty) {
    formData.append("warranty", warranty);
  }
  if (serialPhoto) {
    formData.append("serialPhoto", serialPhoto);
  }

  let response;
  try {
    response = await fetch("/api/extract", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
      body: formData,
    });
  } catch {
    throw new Error("Could not reach the server. Please check your connection and retry.");
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) ||
      `Request failed (${response.status}). Please try again.`;
    throw new Error(message);
  }

  return data;
}
