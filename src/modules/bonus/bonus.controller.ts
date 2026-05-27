import { Request, Response } from "express";
import {validateFields} from "../../utils/validateFields.js"
import ApiResponse from "../../utils/apiResponse.js"
import { addBonusData } from "./bonus.service.js";
import sql from "../../config/database.config.js";
import { buildDateFilter } from "../../services/commonFilter.service.js";

export const addBonus = async (req: Request, res: Response) => {

    const manager_id = req.user?.user_id

    if (!manager_id) {
        return ApiResponse.error(res, "Unauthorized", 401)
    }

    try {
        const { data, error } = validateFields(req.body, ["amount", "employee_id", "reason", "month", "year"])

        if (error) {
            return ApiResponse.error(res, error, 400)
        }

        const bonus = await addBonusData(data, manager_id)
        return ApiResponse.success(res, "Bonus added successfully", { bonus }, 200)

    } catch (error) {
      console.log(error)
        return ApiResponse.error(res, "Internal server error", 500)
    }
}

export const getAllBonuses = async ( req: Request, res: Response ) => {
  try {

    const {data, error} = validateFields(req.query, ["filter", "from", "to"])

    if(error){
        return ApiResponse.error(res, error, 400)
    }

    const dateFilter = buildDateFilter(data.filter, data.from, data.to, "created_at", "b")

    const bonuses = await sql`
      SELECT
        b.*,

        e.first_name, e.last_name, e.job_title,
        g.first_name AS given_by_first_name,
        g.last_name  AS given_by_last_name

      FROM bonuses b
      JOIN employees e
        ON e.employee_id = b.employee_id
      JOIN employees g
        ON g.employee_id = b.given_by
      WHERE 1=1
      ${dateFilter}
      ORDER BY b.created_at DESC
    `;

    return ApiResponse.success(
      res,
      "Bonuses fetched successfully",
      { bonuses },
      200
    );

  } catch (error: any) {
    console.error(error);
    return ApiResponse.error(  res, "Server error", 500 );
  }
};

export const deleteBonus = async (req: Request, res: Response) => {
  try {
    const { bonus_id } = req.params

    const checkData = await sql`SELECT * FROM bonuses WHERE bonus_id = ${bonus_id}`

    if(checkData.length === 0){
        return ApiResponse.error(res, "Data not found", 400)
    }

     await sql`DELETE FROM bonuses WHERE bonus_id = ${bonus_id}`

    return ApiResponse.success(res, "Bonus deleted", {}, 200)
  } catch (error: any) {
    console.error(error)
    return ApiResponse.error(res, "Server error", 500)
  }
}