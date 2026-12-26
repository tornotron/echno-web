/**
 * nav/access/evaluate.ts
 *
 * Access evaluation helpers. Used by the sidebar, permission gates,
 * and any code that needs to check whether a user can see or use a route.
 */

import type { ModuleId } from '@tornotron/echno-core/module/types';
import {
  holdsPermission,
  holdsPermissionOnProject,
  type CurrentUserAccess,
} from '@tornotron/echno-core/access/types';
import {
  OPEN_ACCESS,
  type AccessConfig,
  type Role,
  type Permission,
} from './roles';
import type { ComposedNavItem } from '../types';

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

export interface AccessContext {
  /** The user's org-level role. */
  role?: Role;
  /** Fine-grained permissions granted to the user. */
  permissions?: Permission[];
  /**
   * The user's backend org roles, verbatim from `Employee.orgRoles`, for
   * configs that gate on `allowOrgRoles`. Unlike `enabledModules`, `undefined`
   * here does NOT mean "not gating": an org-role-gated item is denied until a
   * caller supplies the roles, because a reader of unknown standing must not
   * be offered a link that 403s. Callers that never gate on org roles can
   * leave it out with no effect on tier or permission checks.
   */
  orgRoles?: readonly string[];
  /**
   * The user's access on the backend's access matrix, from
   * `GET /access/web/current-user-access`, for configs that gate on
   * `matrixPermission`. Like `orgRoles`, `undefined` denies such a config
   * rather than passing it.
   */
  access?: CurrentUserAccess;
  /** Whether the user is authenticated at all. */
  isAuthenticated: boolean;
  /**
   * The set of modules enabled and entitled for the current org, as loaded
   * from `GET /api/v1/modules/web/enabled`. `undefined` means "not gating by
   * module" — either the check hasn't been wired up by this caller, or the
   * loader fell back after a failed/empty fetch — so every item passes
   * regardless of `moduleId`. An empty `Set` is a real "nothing enabled"
   * answer and does gate.
   */
  enabledModules?: Set<ModuleId>;
}

// ---------------------------------------------------------------------------
// Module gate
// ---------------------------------------------------------------------------

/**
 * Returns true when a nav item's module (if any) is enabled for the org.
 *
 * Items with no `moduleId` are core routes and always pass. When
 * `ctx.enabledModules` is `undefined` the caller isn't gating by module at
 * all (see {@link AccessContext.enabledModules}), so this also passes.
 */
export function isModuleVisible(
  moduleId: ModuleId | undefined,
  ctx: Pick<AccessContext, 'enabledModules'>
): boolean {
  if (!moduleId) return true;
  if (!ctx.enabledModules) return true;
  return ctx.enabledModules.has(moduleId);
}

// ---------------------------------------------------------------------------
// Core evaluator
// ---------------------------------------------------------------------------

/**
 * Returns true when the given AccessConfig allows access for the provided context.
 *
 * Evaluation order:
 *  1. requireAuth check
 *  2. denyRoles check (deny wins over allow)
 *  3. allowRoles check (empty = all roles pass)
 *  4. allowOrgRoles check (any one held passes; missing ctx.orgRoles fails)
 *  5. matrix check: matrixPermission and allMatrixPermissions all held, one of
 *     anyMatrixPermission held, at matrixScope if named (missing ctx.access fails)
 *  6. permissions check (all must pass)
 */
export function canAccess(config: AccessConfig, ctx: AccessContext): boolean {
  if (config.requireAuth && !ctx.isAuthenticated) return false;

  if (
    config.denyRoles?.length &&
    ctx.role &&
    config.denyRoles.includes(ctx.role)
  ) {
    return false;
  }

  if (
    config.allowRoles?.length &&
    (!ctx.role || !config.allowRoles.includes(ctx.role))
  )
    return false;

  if (config.allowOrgRoles?.length) {
    const held = ctx.orgRoles;
    if (!held || !config.allowOrgRoles.some((r) => held.includes(r)))
      return false;
  }

  if (!passesMatrix(config, ctx.access)) return false;

  if (config.permissions?.length) {
    const userPerms = ctx.permissions ?? [];
    const hasAll = config.permissions.every((p) => userPerms.includes(p));
    if (!hasAll) return false;
  }

  return true;
}

/** Whether a config names any access-matrix permission at all. */
export function usesMatrix(config: AccessConfig): boolean {
  return (
    !!config.matrixPermission ||
    !!config.allMatrixPermissions?.length ||
    !!config.anyMatrixPermission?.length
  );
}

/**
 * The matrix part of a gate: `matrixPermission` and every one of
 * `allMatrixPermissions` held, and at least one of `anyMatrixPermission`,
 * each at `matrixScope` when one is named. A config with none passes.
 *
 * A grant counts across the organization; with `matrixProjectId` also on
 * that project, and with `matrixAnyProject` also on any one project.
 */
function passesMatrix(
  config: AccessConfig,
  access: CurrentUserAccess | undefined
): boolean {
  const holds = (permission: string) => {
    const [area, action] = splitMatrixPermission(permission);
    const scope = config.matrixScope;
    if (config.matrixProjectId !== undefined) {
      return holdsPermissionOnProject(
        access,
        config.matrixProjectId,
        area,
        action,
        scope
      );
    }
    if (holdsPermission(access, area, action, scope)) return true;
    return (
      !!config.matrixAnyProject &&
      Object.keys(access?.projectGrants ?? {}).some((projectId) =>
        holdsPermissionOnProject(access, Number(projectId), area, action, scope)
      )
    );
  };
  const all = [
    ...(config.matrixPermission ? [config.matrixPermission] : []),
    ...(config.allMatrixPermissions ?? []),
  ];
  if (!all.every((permission) => holds(permission))) return false;
  if (
    config.anyMatrixPermission?.length &&
    !config.anyMatrixPermission.some((permission) => holds(permission))
  )
    return false;
  return true;
}

/** Splits `<area>:<action>` at its first colon; named actions carry none. */
function splitMatrixPermission(permission: string): [string, string] {
  const colon = permission.indexOf(':');
  return [permission.slice(0, colon), permission.slice(colon + 1)];
}

// ---------------------------------------------------------------------------
// Org-role gate for pages and affordances
// ---------------------------------------------------------------------------

/**
 * Whether a signed-in member holding `orgRoles` (and, for a
 * `matrixPermission` gate, `access`) passes a gate such as
 * `ISSUE_CREATE_ACCESS` or `ASSET_CREATE_ACCESS`.
 * This is `canAccess` for the case a page or a button has: the caller is authenticated, the
 * config names org roles, and the coarse tier is not in play.
 *
 * Fail-closed like `canAccess`: `undefined` roles (the employee record not
 * yet loaded) is a denial, so a gated button is withheld rather than offered
 * and then refused. Callers that want to avoid a flash of "Access Denied"
 * while the record loads should hold the page on their loading state first.
 *
 * A config with `allowRoles` is a programming error here, because no tier is
 * supplied to satisfy it; it is denied rather than silently passed.
 */
export function can(
  config: AccessConfig,
  orgRoles: readonly string[] | undefined,
  access?: CurrentUserAccess
): boolean {
  return canAccess(config, { isAuthenticated: true, orgRoles, access });
}

// ---------------------------------------------------------------------------
// Nav-tree filter
// ---------------------------------------------------------------------------

/**
 * Recursively filter a nav tree to only include items accessible in the
 * given context. Preserves tree shape; removes inaccessible subtrees.
 */
export function filterNavByAccess(
  items: ComposedNavItem[],
  ctx: AccessContext
): ComposedNavItem[] {
  return items
    .filter(
      (item) =>
        canAccess(item.access, ctx) && isModuleVisible(item.moduleId, ctx)
    )
    .map((item) => ({
      ...item,
      children: filterNavByAccess(item.children, ctx),
    }));
}

// ---------------------------------------------------------------------------
// Sidebar access resolution (annotate, don't filter)
// ---------------------------------------------------------------------------

/** A nav item annotated with whether the current context may use it. */
export type ResolvedNavItem = Omit<ComposedNavItem, 'children'> & {
  /** True when the context fails this item's AccessConfig. */
  locked: boolean;
  children: ResolvedNavItem[];
};

/**
 * Recursively annotate a nav tree with a `locked` flag instead of removing
 * inaccessible items, so the sidebar can render them greyed out with a lock.
 *
 * Items marked `hideWhenLocked` are still dropped outright when locked, as are
 * the locked children of an accessible parent — a parent the user *can* open
 * should not advertise sub-pages they cannot reach. Children of a locked parent
 * are kept so the disabled group still reads as a coherent module. A group
 * marked `lockWhenChildless` is locked too when none of its rows is left. A
 * locked row marked `yieldsToOpenPages` gives its place to the gated pages
 * under it that the reader can open.
 *
 * A module-gated item (see `moduleId`) is not merely locked when its module
 * is absent from the enabled set: it is dropped outright, subtree and all,
 * before locking is even computed. Unlike a role/permission lock, there is
 * nothing to upsell here for a module the org's plan doesn't cover.
 */
export function resolveSidebarAccess(
  items: ComposedNavItem[],
  ctx: AccessContext
): ResolvedNavItem[] {
  return items
    .filter((item) => isModuleVisible(item.moduleId, ctx))
    .map((item) => {
      const children = resolveSidebarAccess(item.children, ctx).flatMap(
        (child) => {
          if (!child.locked || !child.yieldsToOpenPages) return [child];
          const pages = openGatedPages(child);
          return pages.length > 0 ? pages : [child];
        }
      );
      const locked =
        !canAccess(item.access, ctx) ||
        (item.lockWhenChildless === true && children.every((c) => c.locked));

      return {
        ...item,
        locked,
        children: locked ? children : children.filter((c) => !c.locked),
      };
    })
    .filter((item) => !(item.locked && item.hideWhenLocked));
}

/**
 * The nearest pages under `item` that carry their own gate and pass it. An
 * ungated page is left out: it says nothing about who the row is for.
 */
function openGatedPages(item: ResolvedNavItem): ResolvedNavItem[] {
  return item.children.flatMap((child) =>
    !child.locked && child.access !== OPEN_ACCESS
      ? [child]
      : openGatedPages(child)
  );
}

// ---------------------------------------------------------------------------
// Role helpers
// ---------------------------------------------------------------------------

/** Returns true when the role is manager or admin. */
export function isManagerOrAbove(role?: Role): boolean {
  return role === 'admin' || role === 'manager';
}

/** Returns true when the role is admin. */
export function isAdmin(role?: Role): boolean {
  return role === 'admin';
}
