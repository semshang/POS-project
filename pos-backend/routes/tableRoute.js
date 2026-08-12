const express = require("express");
const { addTable, getTables, getTableById, updateTable, deleteTable } = require("../controllers/tableController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addTableSchema, updateTableSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("TableManagement", "Create"), validateBody(addTableSchema), addTable);
router.get("/", getTables);
router.get("/:id", getTableById);
router.put("/:id", checkPermission("TableManagement", "Edit"), validateBody(updateTableSchema), updateTable);
router.delete("/:id", checkPermission("TableManagement", "Delete"), deleteTable);

module.exports = router;
