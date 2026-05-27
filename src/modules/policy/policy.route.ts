import express from 'express'
import {
    addPolicy,
    getCompanyPolicies,
    removePolicy,
    togglePolicyStatus,
    updatePolicy
} from './policy.controller.js'
import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'


const policyRouter = express.Router()
policyRouter.use(authorization, checkRole(["admin", "hr"]))

policyRouter.post("/add", addPolicy)

policyRouter.patch("/:policy_key/status", togglePolicyStatus)
policyRouter.patch("/:policy_key", updatePolicy)

policyRouter.get("/", getCompanyPolicies)
policyRouter.delete("/:policy_id", removePolicy)

export default policyRouter