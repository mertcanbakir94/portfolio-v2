"use server";

import { z } from "zod";
import type { RoleItem } from "@/components/panel/experience/role-model";
import { assertSession } from "@/lib/cms/auth";
import { parseInput, toResult, type ActionResult } from "@/lib/cms/result";
import type { RoleRecord } from "@/lib/cms/schema";
import { cms } from "@/lib/cms/server";
import { createRole, deleteRole, reorderRoles, updateRole } from "@/lib/cms/services/roles";
import { versionSchema } from "@/lib/cms/services/version";
import { isSafeDocId, type StoredDoc } from "@/lib/cms/store/types";

const MAX_ID_LENGTH = 80;
const roleIdSchema = z.string().min(1).max(MAX_ID_LENGTH).refine(isSafeDocId, "invalid");

function toItem(doc: StoredDoc<RoleRecord>): RoleItem {
  return { id: doc.id, data: doc.data, updatedAt: doc.updatedAt };
}

export async function createRoleAction(input: unknown): Promise<ActionResult<RoleItem>> {
  return toResult(async () => {
    await assertSession();
    return toItem(await createRole(await cms(), input));
  });
}

/** `openedAt` is the `updatedAt` the card last saw; a role saved elsewhere since then is not overwritten. */
export async function updateRoleAction(id: unknown, input: unknown, openedAt: unknown): Promise<ActionResult<RoleItem>> {
  return toResult(async () => {
    await assertSession();
    return toItem(await updateRole(await cms(), parseInput(roleIdSchema, id), input, new Date(), parseInput(versionSchema, openedAt)));
  });
}

export async function deleteRoleAction(id: unknown): Promise<ActionResult<null>> {
  return toResult(async () => {
    await assertSession();
    await deleteRole(await cms(), parseInput(roleIdSchema, id));
    return null;
  });
}

/** `ids` lists every role, first to last. Returns the roles in their stored order. */
export async function reorderRolesAction(ids: unknown): Promise<ActionResult<RoleItem[]>> {
  return toResult(async () => {
    await assertSession();
    return (await reorderRoles(await cms(), ids)).map(toItem);
  });
}
