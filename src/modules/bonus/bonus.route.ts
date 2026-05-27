import express from 'express'

import { authorization } from '../../middlewares/auth.middleware.js'
import { checkRole } from '../../middlewares/checkrole.middleware.js'
import {
    addBonus,
    deleteBonus,
    getAllBonuses
} from './bonus.controller.js'

const bonusRouter = express.Router()

bonusRouter.use(authorization, checkRole(["admin"]))

bonusRouter.post("/add_bonus", addBonus)
bonusRouter.get("/get_bonus", getAllBonuses)
bonusRouter.delete("/delete_bonus/:bonus_id", deleteBonus)


export default bonusRouter