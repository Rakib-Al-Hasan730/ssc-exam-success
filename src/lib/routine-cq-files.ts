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
