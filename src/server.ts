import dotenv from "dotenv";
dotenv.config();
import app from "./app.js";

const HOST = process.env.HOST || "localhost";
const PORT = process.env.PORT || 5000;

const startServer = () => {
  app.listen(PORT, () => {
    console.log(`Server is live on ${PORT}, HOST ${HOST}`);
  });
};

startServer();