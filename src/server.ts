import dotenv from "dotenv";
dotenv.config();
import app from "./app.js";

const PORT = process.env.PORT || 3000;

const startServer = () => {
  app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`Server is live on port ${PORT}`);
  });
};

startServer();