import { Request, Response } from "express";
import sql from "../../config/database.config.js";
import {validateFields} from "../../utils/validateFields.js"
import ApiResponse from "../../utils/apiResponse.js"

export const addPolicy = async (req: Request, res: Response) => {

  const manager_id = req.user?.user_id;

  if (!manager_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  const body = validateFields(req.body, ["policy_key", "policy_value", "description"])

  if (body.error) {
    return ApiResponse.error(res, body.error, 400)
  }

  try {

    const data = body.data

    const policy = await sql`
    INSERT INTO policies (policy_key, policy_value, description) VALUES (${data.policy_key}, ${data.policy_value}, ${data.description})
    RETURNING policy_id` ;

    return ApiResponse.success(res, "Policy publised successfully .", policy[0], 200)

  } catch (error) {
    return ApiResponse.error(res, "Server error .", 500)
  }

}

export const updatePolicy = async ( req: Request, res: Response  ) => {
  const { policy_key } = req.params

  const body = validateFields(req.body, [
    "policy_value",
    "description",
  ])

  if (body.error) {
    return ApiResponse.error(res, body.error, 400)
  }

  try {
    const updated = await sql`
      UPDATE policies
      SET
        policy_value = ${body.data.policy_value},
        description = ${body.data.description}
      WHERE policy_key = ${policy_key}
      RETURNING *
    `

    if (updated.length === 0) {
      return ApiResponse.error( res, "Policy not found.", 404  )
    }

    return ApiResponse.success(
      res,
      "Policy updated successfully.",
      updated[0],
      200
    )
  } catch {
    return ApiResponse.error(res, "Server error.", 500)
  }
}

export const togglePolicyStatus = async ( req: Request,  res: Response ) => {
  const { policy_key } = req.params
  const { is_active } = req.body

  try {
    const updated = await sql`
      UPDATE policies
      SET is_active = ${is_active}
      WHERE policy_key = ${policy_key}
      RETURNING *
    `

    if (updated.length === 0) {
      return ApiResponse.error( res, "Policy not found.", 404 )
    }

    return ApiResponse.success(
      res,
      "Policy status updated.",
      updated[0],
      200
    )
  } catch {
    return ApiResponse.error(res, "Server error.", 500)
  }
}

export const removePolicy = async ( req: Request, res: Response ) => {
  const { policy_id } = req.params

  try {
    const deleted = await sql`
      DELETE FROM policies
      WHERE policy_id = ${policy_id}
      RETURNING policy_id
    `

    if (deleted.length === 0) {
      return ApiResponse.error( res, "Policy not found.", 404 )
    }

    return ApiResponse.success(
      res,
      "Policy deleted successfully.",
      deleted[0].policy_id,
      200
    )
  } catch {
    return ApiResponse.error(res, "Server error.", 500)
  }
}

export const getCompanyPolicies = async (req: Request, res: Response) => {
  const Access_id = req.user?.user_id;

  if (!Access_id) {
    return ApiResponse.error(res, "Access denied.", 400);
  }

  try {

    const policies = await sql
      `SELECT  
      policy_id, policy_key, policy_value, description, is_active, created_at AS publised_at
       FROM policies`;

    return ApiResponse.success(res, "All policies", policies, 200)

  } catch (error) {
    return ApiResponse.error(res, "Internal server error .", 500)
  }
}