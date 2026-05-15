import { validateFields } from "../../utils/validateFields.js";
export const validateProfileUpdate = (body, oldProfileImage) => {
    const requiredFields = [
        "switch_to", "email", "job_title", "department_id",
    ];
    const newImage = body.profile_image;
    if (newImage &&
        newImage !== oldProfileImage) {
        requiredFields.push("profile_image", "profile_public_key");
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
        data: data
    };
};
