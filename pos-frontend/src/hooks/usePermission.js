import { useSelector } from 'react-redux';

export const usePermission = () => {
  const { role, isAuth, permissions } = useSelector((state) => state.user);

  const hasRole = (allowedRoles) => {
    if (!isAuth) return false;
    
    // Owner and Admin usually bypass all strict permission gating on UI, similar to backend
    if (role === 'Owner' || role === 'Admin') return true;

    if (!Array.isArray(allowedRoles)) {
      return role === allowedRoles;
    }

    return allowedRoles.includes(role);
  };

  const hasPermission = (moduleName, action) => {
    if (!isAuth) return false;

    // Owner and Admin bypass
    if (role === 'Owner' || role === 'Admin') return true;

    if (!permissions || typeof permissions !== 'object') return false;

    // The permissions object from Redux might be a Map-like object or plain object
    const moduleActions = permissions[moduleName];
    if (!moduleActions || !Array.isArray(moduleActions)) return false;

    return moduleActions.includes(action);
  };

  return { hasRole, hasPermission, currentRole: role, permissions };
};
