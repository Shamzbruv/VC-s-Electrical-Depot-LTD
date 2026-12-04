export type Permission='dispatch'|'catalog'|'leads'|'website'|'access'|'reports';
export type Profile={id:string;role:string;email:string;permissions:Permission[]|null};
export const permissionLabels:Record<Permission,string>={
  dispatch:'Delivery supervision',catalog:'Products and photos',leads:'Customer enquiries',
  website:'Website editor',access:'Staff access',reports:'Operations reports',
};
export type StaffRole='owner'|'admin'|'supervisor';
export const roles:Record<string,string>={owner:'Owner',admin:'Admin',supervisor:'Supervisor'};
export const staffRoles:StaffRole[]=['owner','admin','supervisor'];
export const defaultPermissions:Record<string,Permission[]>={
  owner:['dispatch','catalog','leads','website','reports','access'],
  admin:['dispatch','catalog','leads','website','reports'],
  supervisor:['dispatch'],
};
export const canPreviewStaffRoles=(role:string)=>role==='owner'||role==='admin';

// Supabase stores this preset as an admin account limited to the dispatch workspace.
export function portalRole(role:string,permissions:readonly string[]|null):StaffRole {
  if(role==='owner')return 'owner';
  if(role==='supervisor'||(role==='admin'&&permissions?.length===1&&permissions[0]==='dispatch'))return 'supervisor';
  return 'admin';
}

export function normalizeProfile(profile:{id:string;role:string;email:string;permissions:string[]|null}):Profile {
  const mapped=(profile.permissions||[]).map(scope=>scope==='drive'?'dispatch':['finance','finance_reports'].includes(scope)?'reports':scope);
  const permissions=[...new Set(mapped.filter((scope):scope is Permission=>Object.keys(permissionLabels).includes(scope)))];
  return {...profile,role:portalRole(profile.role,permissions),permissions};
}
