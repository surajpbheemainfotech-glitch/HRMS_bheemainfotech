"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDocumentUpload = exports.createImageUpload = void 0;
const multer_1 = __importDefault(require("multer"));
const multer_storage_cloudinary_1 = __importDefault(require("multer-storage-cloudinary"));
const cloud_config_js_1 = __importDefault(require("../config/cloud.config.js"));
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
const createImageUpload = (folderName) => {
    const storage = new multer_storage_cloudinary_1.default({
        cloudinary: cloud_config_js_1.default,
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
    return (0, multer_1.default)({
        storage,
        fileFilter: imageFilter,
        limits: { fileSize: 5 * 1024 * 1024 } // 5MB
    });
};
exports.createImageUpload = createImageUpload;
const createDocumentUpload = (folderName) => {
    const storage = new multer_storage_cloudinary_1.default({
        cloudinary: cloud_config_js_1.default,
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
    return (0, multer_1.default)({
        storage,
        fileFilter: documentFilter,
        limits: { fileSize: 10 * 1024 * 1024 } // 10MB
    });
};
exports.createDocumentUpload = createDocumentUpload;
