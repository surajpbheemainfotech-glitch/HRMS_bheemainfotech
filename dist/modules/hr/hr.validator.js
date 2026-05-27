import { validateFields } from "../../utils/validateFields.js";
// Helper: safely coerce string | string[] to string
export const asString = (value) => Array.isArray(value) ? value[0] : String(value ?? "");
export const validateProfileUpdate = (body, oldProfileImage) => {
    const requiredFields = [
        "switch_to", "email", "job_title", "department_id",
    ];
    const newImage = asString(body.profile_image);
    if (newImage && newImage !== oldProfileImage) {
        requiredFields.push("profile_image", "profile_public_key");
    }
    const switchTo = asString(body.switch_to);
    if (switchTo === "PAID") {
        requiredFields.push("stipend");
    }
    if (switchTo === "FULL_TIME") {
        requiredFields.push("salary");
    }
    const { error, data } = validateFields(body, requiredFields);
    return {
        error,
        data: data,
    };
};
