export interface FileUploadError {
  code: string;
  message: string;
}

export interface FileUploadRejection {
  file?: File;
  name: string;
  errors: readonly FileUploadError[];
}

export interface FileUploadSelection {
  accepted: File[];
  rejected: FileUploadRejection[];
  source: "picker" | "drop";
}

export interface FileUploadConstraints {
  accept?: string;
  multiple?: boolean;
  maxFiles?: number;
  maxFileSize?: number;
  selectedCount?: number;
  validate?: (file: File) => readonly FileUploadError[] | undefined;
}

export function assertFileUploadConstraints({ maxFiles, maxFileSize, selectedCount = 0 }: FileUploadConstraints) {
  for (const [name, value] of [["maxFiles", maxFiles], ["maxFileSize", maxFileSize], ["selectedCount", selectedCount]] as const) {
    if (value !== undefined && (!Number.isFinite(value) || value < 0 || (name !== "maxFileSize" && !Number.isSafeInteger(value)))) {
      throw new RangeError(`${name} must be a finite, nonnegative ${name === "maxFileSize" ? "number" : "integer"}.`);
    }
  }
}

export function matchesFileType(file: Pick<File, "name" | "type">, accept?: string) {
  const tokens = accept?.toLowerCase().split(",").map(token => token.trim()).filter(Boolean) ?? [];
  return !tokens.length || tokens.some(token => token === "*/*" || (token.startsWith(".")
    ? file.name.toLowerCase().endsWith(token)
    : token.endsWith("/*")
      ? file.type.toLowerCase().startsWith(token.slice(0, -1))
      : file.type.toLowerCase() === token));
}

/** One validation path for native picks and extracted drop items. */
export function validateFileSelection(
  candidates: readonly FileUploadRejection[],
  constraints: FileUploadConstraints,
): Omit<FileUploadSelection, "source"> {
  assertFileUploadConstraints(constraints);
  const { accept, multiple = false, maxFiles, maxFileSize, selectedCount = 0, validate } = constraints;
  const limit = multiple ? (maxFiles === undefined ? Infinity : Math.max(0, maxFiles - selectedCount)) : Math.min(1, maxFiles ?? 1);
  const accepted: File[] = [];
  const rejected: FileUploadRejection[] = [];
  for (const candidate of candidates) {
    const { file, name } = candidate;
    const errors: FileUploadError[] = [...candidate.errors];
    if (file && !errors.length) {
      if (!matchesFileType(file, accept)) errors.push({ code: "file-type", message: "This file type is not supported." });
      if (maxFileSize !== undefined && file.size > maxFileSize) errors.push({ code: "file-size", message: "This file exceeds the size limit." });
      if (!errors.length && validate) {
        try { errors.push(...(validate(file) ?? [])); }
        catch { errors.push({ code: "validation-failed", message: "This file could not be checked. Try again." }); }
      }
      if (!errors.length && accepted.length >= limit) errors.push({ code: "file-count", message: "The file limit has been reached." });
    }
    if (errors.length) rejected.push({ file, name, errors });
    else if (file) accepted.push(file);
  }
  return { accepted, rejected };
}
