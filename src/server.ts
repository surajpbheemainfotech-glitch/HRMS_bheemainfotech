import dotenv from "dotenv" ;
import app from "./app.js";
dotenv.config();

const HOST = process.env.HOST ;
const PORT = process.env.PORT ;

  const startServer = () =>{

    app.listen(PORT , () =>{
        console.log(`Server is live on ${PORT} , HOST ${HOST} ..`)
    })
  }


  startServer() ;