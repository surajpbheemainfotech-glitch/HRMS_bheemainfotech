import { validateFields } from "../../utils/validateFields.js";

interface ProfileUpdateData {
  switch_to: "PAID" | "FULL_TIME" | string;
  email: string;
  job_title: string;
  department_id: string;
  salary?: number;
  stipend?: number;
  profile_image?: string;
  profile_public_key?: string;
}

export const validateProfileUpdate = (
  body: any,
  oldProfileImage: string | null
): { error: string | null; data: ProfileUpdateData } => {

  const requiredFields = [
    "switch_to", "email", "job_title", "department_id",
  ];

  const newImage = body.profile_image;

  if (
    newImage &&
    newImage !== oldProfileImage
  ) {
    requiredFields.push(
      "profile_image",
      "profile_public_key"
    );
  }

  if (body.switch_to === "PAID") {
    requiredFields.push("stipend");
  }

  if (body.switch_to === "FULL_TIME") {
    requiredFields.push("salary");
  }

  const { error, data } = validateFields(body, requiredFields);

  return {
    error,
    data: data as ProfileUpdateData
  };
};