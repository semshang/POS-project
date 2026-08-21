const express = require("express");
const categoryController = require("../controllers/categoryController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { categorySchema, updateCategorySchema } = require("../utils/validators");

const router = express.Router();

// All routes require authentication
router.use(isVerifiedUser);

router.post("/", checkPermission("FoodManagement", "Create"), validateBody(categorySchema), categoryController.addCategory);
router.get("/", categoryController.getCategories);
router.put("/:id", checkPermission("FoodManagement", "Edit"), validateBody(updateCategorySchema), categoryController.updateCategory);
router.delete("/:id", checkPermission("FoodManagement", "Delete"), categoryController.deleteCategory);

module.exports = router;
