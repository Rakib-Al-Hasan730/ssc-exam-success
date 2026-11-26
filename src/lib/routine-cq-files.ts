type OperationResult = { data?: unknown[] | null; error: Error | null };

/**
 * Storage objects must be removed before their metadata row. Student Storage
 * DELETE access is scoped by the authenticated user's own editable submission
 * path; it intentionally does not require metadata to exist so partial uploads
 * can be cleaned up safely.
 */
export async function removeRoutineCqAttachment(
  removeStorageObject: () => PromiseLike<OperationResult>,
  removeMetadataRow: () => PromiseLike<OperationResult>,
): Promise<void> {
  const storageResult = await removeStorageObject();
  if (storageResult.error) throw storageResult.error;

  const metadataResult = await removeMetadataRow();
  if (metadataResult.error) {
    throw new Error(
      "ফাইলটি Storage থেকে মুছে গেছে, কিন্তু metadata পরিষ্কার হয়নি। আবার চেষ্টা করো।",
      { cause: metadataResult.error },
    );
  }
  if (!Array.isArray(metadataResult.data) || metadataResult.data.length !== 1) {
    throw new Error(
      "Storage থেকে ফাইল মুছে গেছে, কিন্তু metadata row delete নিশ্চিত করা যায়নি। Refresh করে আবার চেষ্টা করো।",
    );
  }
}

/**
 * If the object upload succeeds but metadata insertion fails, try to remove
 * the untracked object. The Storage DELETE policy permits this only below the
 * authenticated user's own Draft/returned submission path.
 */
export async function rollbackRoutineCqUpload(
  removeStorageObject: () => PromiseLike<OperationResult>,
  metadataError: Error,
): Promise<never> {
  const cleanupResult = await removeStorageObject();
  if (cleanupResult.error) {
    throw new Error(
      "ফাইলের তথ্য সংরক্ষণ হয়নি এবং অস্থায়ী ফাইল পরিষ্কার করা যায়নি।",
      { cause: cleanupResult.error },
    );
  }
  throw metadataError;
}
