import { validateFields } from "../../utils/validateFields.js";
 
interface ProfileUpdateData {
  switch_to?: "PAID" | "FULL_TIME";
  email?: string;
  job_title?: string;
  department_id?: string;
  salary?: number;
  stipend?: number;
  profile_image?: string;
  profile_public_key?: string;
}
 
// Helper: safely coerce string | string[] to string
export const asString = (value: unknown): string =>
  Array.isArray(value) ? value[0] : String(value ?? "");
 
export const validateProfileUpdate = (
  body: any,
  oldProfileImage: string | null
): { error: string | null; data: ProfileUpdateData } => {
 
  const requiredFields: string[] = [
    "switch_to", "email", "job_title", "department_id",
  ];

  const newImage: string = asString(body.profile_image);
 
  if (newImage && newImage !== oldProfileImage) {
    requiredFields.push("profile_image", "profile_public_key");
  }
 
  const switchTo: string = asString(body.switch_to);
 
  if (switchTo === "PAID") {
    requiredFields.push("stipend");
  }
 
  if (switchTo === "FULL_TIME") {
    requiredFields.push("salary");
  }
 
  const { error, data } = validateFields(body, requiredFields);
 
  return {
    error,
    data: data as ProfileUpdateData,
  };
};