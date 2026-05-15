import { validateFields } from "../../utils/validateFields";

export const validateProfileUpdate = (
  body: any,
  oldProfileImage: string | null
) => {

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

  return validateFields(
    body,
    requiredFields
  );
};