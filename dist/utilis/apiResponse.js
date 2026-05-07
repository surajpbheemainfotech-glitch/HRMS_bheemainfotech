class ApiResponse {
    static success(res, message = "Success", data = null, statusCode = 200) {
        return res.status(statusCode).json({
            success: true,
            message,
            data
        });
    }
    static error(res, message = "Error", statusCode = 500, data = null) {
        return res.status(statusCode).json({
            success: false,
            message,
            data
        });
    }
}
export default ApiResponse;
