type OperationResult = { error: Error | null };

/**
 * Storage objects must be removed before their metadata row. The student
 * Storage DELETE policy verifies that the metadata row still exists.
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
      "ফাইলের তথ্য সংরক্ষণ হয়নি এবং অস্থায়ী ফাইল পরিষ্কার করা যায়নি। Admin-কে জানাও।",
      { cause: cleanupResult.error },
    );
  }
  throw metadataError;
}
