import { Response } from "express";

class ApiResponse {
  static success(
    res: Response,
    message: string = "Success",
    data: any = null,
    statusCode: number = 200
  ) {
    return res.status(statusCode).json({
      success: true,
      message,
      data
    });
  }

  static error(
    res: Response,
    message: string = "Error",
    statusCode: number = 500,
    data: any = null
  ) {
    return res.status(statusCode).json({
      success: false,
      message,
      data
    });
  }
}

export default ApiResponse;