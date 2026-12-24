import type {
  FinanceCategoryTypeValue,
  ParsedCreateFinanceCategoryInput,
  ParsedUpdateFinanceCategoryInput,
} from "@/lib/finance-schemas";
import { prisma } from "@/lib/prisma";
import {
  createFinanceCategoryRecord,
  deleteFinanceCategoryRecord,
  findAllFinanceCategories,
  findFinanceCategoryByIdForUser,
  snapshotCategoryNameOnTransactions,
  updateFinanceCategoryRecord,
} from "@/repositories/finance.repository";
import type { FinanceCategoryDTO } from "./shared";

export interface FinanceCategoriesPageDTO {
  categories: FinanceCategoryDTO[];
}

function handleCategoryUniqueError(err: unknown, name: string): never {
  if (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2002"
  ) {
    throw new Error(`Kategori "${name}" sudah ada.`);
  }
  throw err;
}

export async function createFinanceCategory(
  userId: string,
  data: ParsedCreateFinanceCategoryInput
) {
  try {
    return await createFinanceCategoryRecord({
      userId,
      name: data.name,
      type: data.type,
      isEssential: data.type === "EXPENSE" ? data.isEssential : false,
    });
  } catch (err) {
    handleCategoryUniqueError(err, data.name);
  }
}

export async function updateFinanceCategory(
  userId: string,
  data: ParsedUpdateFinanceCategoryInput
) {
  return prisma.$transaction(async (tx) => {
    const existing = await findFinanceCategoryByIdForUser(data.id, userId, tx);
    try {
      await updateFinanceCategoryRecord(
        data.id,
        userId,
        {
          name: data.name,
          type: data.type,
          isEssential: data.type === "EXPENSE" ? data.isEssential : false,
        },
        tx
      );
      if (data.name !== existing.name) {
        await snapshotCategoryNameOnTransactions(
          userId,
          data.id,
          data.name,
          tx
        );
      }
    } catch (err) {
      handleCategoryUniqueError(err, data.name);
    }
  });
}

export async function archiveFinanceCategory(
  userId: string,
  categoryId: string
) {
  await findFinanceCategoryByIdForUser(categoryId, userId);
  return updateFinanceCategoryRecord(categoryId, userId, { isArchived: true });
}

export async function restoreFinanceCategory(
  userId: string,
  categoryId: string
) {
  await findFinanceCategoryByIdForUser(categoryId, userId);
  return updateFinanceCategoryRecord(categoryId, userId, { isArchived: false });
}

/**
 * Deletes a category while keeping all related transactions intact with their
 * historical category name snapshot (`ON DELETE SET NULL` in PostgreSQL).
 */
export async function deleteFinanceCategory(
  userId: string,
  categoryId: string
) {
  return prisma.$transaction(async (tx) => {
    const category = await findFinanceCategoryByIdForUser(
      categoryId,
      userId,
      tx
    );
    await snapshotCategoryNameOnTransactions(
      userId,
      categoryId,
      category.name,
      tx
    );
    await deleteFinanceCategoryRecord(categoryId, userId, tx);
  });
}

export async function getFinanceCategoriesData(
  userId: string
): Promise<FinanceCategoriesPageDTO> {
  const categories = await findAllFinanceCategories(userId);
  return {
    categories: categories.map((c) => ({
      id: c.id,
      name: c.name,
      type: c.type as FinanceCategoryTypeValue,
      isEssential: c.isEssential,
      isArchived: c.isArchived,
      sortOrder: c.sortOrder,
      transactionCount: c._count.transactions,
    })),
  };
}
