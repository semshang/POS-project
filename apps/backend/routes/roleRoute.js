const express = require('express');
const { getRoles, getRoleById, addRole, updateRole, deleteRole } = require('../controllers/roleController');
const { isVerifiedUser } = require('../middlewares/tokenVerification');
const { checkPermission, checkRole } = require('../middlewares/rbacMiddleware');
const { validateBody } = require('../middlewares/validationMiddleware');
const { roleSchemaZod } = require('../utils/validators');

const router = express.Router();

router.use(isVerifiedUser, checkRole(["Owner", "Admin"]));
// Require "RoleManagement" View permission to fetch roles, Create/Edit to modify
router.get('/', checkPermission('RoleManagement', 'View'), getRoles);
router.get('/:id', checkPermission('RoleManagement', 'View'), getRoleById);
router.post('/', checkPermission('RoleManagement', 'Create'), validateBody(roleSchemaZod), addRole);
router.put('/:id', checkPermission('RoleManagement', 'Edit'), validateBody(roleSchemaZod), updateRole);
router.delete('/:id', checkPermission('RoleManagement', 'Delete'), deleteRole);

module.exports = router;
