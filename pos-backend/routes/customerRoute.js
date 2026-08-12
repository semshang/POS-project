const express = require("express");
const { addCustomer, getCustomers, getCustomerById, updateCustomer, deleteCustomer } = require("../controllers/customerController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addCustomerSchema, updateCustomerSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("CustomerManagement", "Create"), validateBody(addCustomerSchema), addCustomer);
router.get("/", getCustomers);
router.get("/:id", getCustomerById);
router.put("/:id", checkPermission("CustomerManagement", "Edit"), validateBody(updateCustomerSchema), updateCustomer);
router.delete("/:id", checkPermission("CustomerManagement", "Delete"), deleteCustomer);

module.exports = router;
