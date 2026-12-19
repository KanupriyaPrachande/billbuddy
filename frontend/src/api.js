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

export async function assessFault({
  idToken,
  faultText,
  faultPhotoDataUrl,
  clauses,
  warrantyText,
  warrantyExpiry,
  warrantyStatus,
  purchaseDate,
  warrantyMonths,
  productName,
  brand,
  modelNumber,
  serialNumber,
  invoiceNumber,
  sellerName,
}) {
  let response;
  try {
    response = await fetch("/api/assess", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${idToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        faultText,
        faultPhoto: faultPhotoDataUrl || null,
        clauses: clauses || [],
        warrantyText: warrantyText || null,
        warrantyExpiry: warrantyExpiry || null,
        warrantyStatus: warrantyStatus || null,
        purchaseDate: purchaseDate || null,
        warrantyMonths:
          warrantyMonths !== null && warrantyMonths !== undefined && warrantyMonths !== ""
            ? Number(warrantyMonths)
            : null,
        productName: productName || null,
        brand: brand || null,
        modelNumber: modelNumber || null,
        serialNumber: serialNumber || null,
        invoiceNumber: invoiceNumber || null,
        sellerName: sellerName || null,
      }),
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
      `Assessment failed (${response.status}). Please try again.`;
    throw new Error(message);
  }

  return data;
}
