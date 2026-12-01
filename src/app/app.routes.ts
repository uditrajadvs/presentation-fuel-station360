import { Routes } from '@angular/router';
import { Login } from './auth/login';
import { PasswordRecovery } from './auth/password-recovery';
import { WorkspaceShell } from './workspace/workspace-shell';
import { workspacePages } from './workspace/workspace-pages';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', component: Login, title: 'Sign in | FuelStation360' },
  {
    path: 'workspace',
    component: WorkspaceShell,
    title: 'Dashboard | FuelStation360',
    children: [{
      path: 'employees/add',
      title: 'Add Employee | FuelStation360',
      loadComponent: () => import('./workspace/employee/employee-create').then((module) => module.EmployeeCreate),
    }, {
      path: 'employees/:employeeId/edit',
      title: 'Edit Employee | FuelStation360',
      loadComponent: () => import('./workspace/employee/employee-create').then((module) => module.EmployeeCreate),
    }, {
      path: 'tanks',
      title: 'Tank Configuration | FuelStation360',
      data: { tankPage: true },
      loadComponent: () => import('./workspace/equipment/equipment-setup').then((module) => module.EquipmentSetup),
    }, {
      path: 'dispensers-nozzles',
      title: 'Dispensers & Nozzles | FuelStation360',
      loadComponent: () => import('./workspace/equipment/equipment-setup').then((module) => module.EquipmentSetup),
    }, {
      path: 'role-permissions',
      title: 'Roles & Permissions | FuelStation360',
      loadComponent: () => import('./workspace/permissions/role-permissions').then((module) => module.RolePermissions),
    }, {
      path: 'opening-balances',
      title: 'Opening Balance Setup | FuelStation360',
      loadComponent: () => import('./workspace/opening-balances/opening-balances').then((module) => module.OpeningBalances),
    }, {
      path: 'supplier',
      title: 'OMC / Supplier | FuelStation360',
      loadComponent: () => import('./workspace/supplier/supplier-setup').then((module) => module.SupplierSetup),
    }, {
      path: 'bank-accounts',
      title: 'Bank Accounts | FuelStation360',
      loadComponent: () => import('./workspace/bank-accounts/bank-accounts').then((module) => module.BankAccounts),
    }, ...workspacePages.filter(({ path }) => path !== '').map(({ path, label }) => ({
      path,
      title: `${label} | FuelStation360`,
      data: { label },
      loadComponent: path === 'employees'
        ? () => import('./workspace/employee/employee-roster').then((module) => module.EmployeeRoster)
        : () => import('./workspace/workspace-placeholder').then((module) => module.WorkspacePlaceholder),
    }))],
  },
  { path: 'forgot-password', component: PasswordRecovery, title: 'Forgot password | FuelStation360' },
  { path: 'reset-password', component: PasswordRecovery, title: 'Reset password | FuelStation360' },
  { path: '**', redirectTo: 'login' },
];
