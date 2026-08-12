export const hasPermission = (user: any, moduleName: string, action: string): boolean => {
  if (!user || !user.roleName) return false;
  
  // Owner and Admin have implicit full access
  if (user.roleName === 'Owner' || user.roleName === 'Admin') return true;

  const permissions = user.permissions;
  if (!permissions) return false;

  const modulePerms = permissions[moduleName];
  if (!modulePerms || !Array.isArray(modulePerms)) return false;

  return modulePerms.includes(action);
};

export const hasAnyPermission = (user: any, moduleName: string): boolean => {
  if (!user || !user.roleName) return false;
  if (user.roleName === 'Owner' || user.roleName === 'Admin') return true;

  const permissions = user.permissions;
  if (!permissions) return false;

  const modulePerms = permissions[moduleName];
  return !!(modulePerms && Array.isArray(modulePerms) && modulePerms.length > 0);
};
