const express = require('express');
const { getRoles, getRoleById, addRole, updateRole, deleteRole } = require('../controllers/roleController');
const { isVerifiedUser } = require('../middlewares/tokenVerification');
const { checkPermission } = require('../middlewares/rbacMiddleware');

const router = express.Router();

router.use(isVerifiedUser);
// Require "RoleManagement" View permission to fetch roles, Create/Edit to modify
router.get('/', checkPermission('RoleManagement', 'View'), getRoles);
router.get('/:id', checkPermission('RoleManagement', 'View'), getRoleById);
router.post('/', checkPermission('RoleManagement', 'Create'), addRole);
router.put('/:id', checkPermission('RoleManagement', 'Edit'), updateRole);
router.delete('/:id', checkPermission('RoleManagement', 'Delete'), deleteRole);

module.exports = router;
