import multer from "multer";
import CloudinaryStorage from "multer-storage-cloudinary";
import cloudinary from "../config/cloud.config.js";
const imageFilter = (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error("Only image files allowed"), false);
    }
};
const documentFilter = (req, file, cb) => {
    const allowedTypes = [
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    }
    else {
        cb(new Error("Only PDF and text files allowed"), false);
    }
};
export const createImageUpload = (folderName) => {
    const storage = new CloudinaryStorage({
        cloudinary,
        params: async (req, file) => {
            let baseName = file.originalname
                .replace(/\.[^/.]+$/, "")
                .replace(/[^a-zA-Z0-9-_]/g, "-")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, "");
            if (!baseName)
                baseName = "image";
            baseName = baseName.substring(0, 40);
            return {
                folder: folderName,
                resource_type: "image",
                public_id: `${Date.now()}-${baseName}`,
                allowed_formats: ["jpg", "jpeg", "png", "webp"],
            };
        },
    });
    return multer({
        storage,
        fileFilter: imageFilter,
        limits: { fileSize: 5 * 1024 * 1024 } // 5MB
    });
};
export const createDocumentUpload = (folderName) => {
    const storage = new CloudinaryStorage({
        cloudinary,
        params: async (req, file) => {
            let baseName = file.originalname
                .replace(/\.[^/.]+$/, "")
                .replace(/[^a-zA-Z0-9-_]/g, "-")
                .replace(/-+/g, "-")
                .replace(/^-|-$/g, "");
            if (!baseName)
                baseName = "document";
            baseName = baseName.substring(0, 40);
            return {
                folder: folderName,
                resource_type: "raw",
                public_id: `${Date.now()}-${baseName}`,
                format: file.originalname.split(".").pop(),
            };
        },
    });
    return multer({
        storage,
        fileFilter: documentFilter,
        limits: { fileSize: 10 * 1024 * 1024 } // 10MB
    });
};
