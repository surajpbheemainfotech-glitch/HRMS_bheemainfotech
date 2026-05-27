import express from 'express'
import { addPolicy, getCompanyPolicies, removePolicy, togglePolicyStatus, updatePolicy } from './policy.controller'
import { authorization } from '../../middlewares/auth.middleware'
import { checkRole } from '../../middlewares/checkrole.middleware'


const policyRouter = express.Router()
policyRouter.use(authorization, checkRole(["admin", "hr"]))

policyRouter.post("/add", addPolicy)

policyRouter.patch("/:policy_key/status", togglePolicyStatus)
policyRouter.patch("/:policy_key", updatePolicy)

policyRouter.get("/", getCompanyPolicies)
policyRouter.delete("/:policy_id", removePolicy)

export default policyRouter