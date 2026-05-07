export const validateFields = (data: any, fields: string[]) => {
  const missing: string[] = [];
  const cleaned: any = {};

  for (const field of fields) {
    if (!data[field]) {
      missing.push(field);
    } else {
      cleaned[field] = data[field];
    }
  }

  if (missing.length > 0) {
    return { error: `Missing fields: ${missing.join(", ")}` };
  }

  return { error: null, data: cleaned };
};