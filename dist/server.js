"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const app_js_1 = __importDefault(require("./app.js"));
const HOST = process.env.HOST || "localhost";
const PORT = process.env.PORT || 5000;
const startServer = () => {
    app_js_1.default.listen(PORT, () => {
        console.log(`Server is live on ${PORT}, HOST ${HOST}`);
    });
};
startServer();
