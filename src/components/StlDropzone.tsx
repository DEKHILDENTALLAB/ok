import { type ChangeEvent, type DragEvent, useRef, useState } from 'react';
import { FileBox, Trash2, UploadCloud } from 'lucide-react';

export interface AttachedStlFile {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
}

const ACCEPTED_EXTENSIONS = ['.stl', '.ply', '.obj', '.zip'];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} Mo`;
}

function isAcceptedDentalFile(filename: string): boolean {
  const lower = filename.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

interface StlDropzoneProps {
  files: AttachedStlFile[];
  onChange: (files: AttachedStlFile[]) => void;
}

export function StlDropzone({ files, onChange }: StlDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const appendFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;

    const rejected: string[] = [];
    const next: AttachedStlFile[] = [...files];

    for (const file of Array.from(incoming)) {
      if (!isAcceptedDentalFile(file.name)) {
        rejected.push(file.name);
        continue;
      }

      const duplicate = next.some(
        (existing) => existing.name === file.name && existing.sizeBytes === file.size
      );
      if (duplicate) continue;

      next.push({
        id: `${file.name}-${file.size}-${file.lastModified}`,
        file,
        name: file.name,
        sizeBytes: file.size,
      });
    }

    onChange(next);

    if (rejected.length > 0) {
      setErrorMessage(
        `Format non pris en charge (${rejected.join(', ')}). Déposez des fichiers .stl, .ply, .obj ou .zip.`
      );
    } else {
      setErrorMessage(null);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    appendFiles(e.target.files);
    // Reset input so selecting the same file again after deletion still triggers onChange
    e.target.value = '';
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    appendFiles(e.dataTransfer.files);
  };

  const handleRemove = (id: string) => {
    onChange(files.filter((f) => f.id !== id));
    if (errorMessage) setErrorMessage(null);
  };

  const handleOpenPicker = () => {
    inputRef.current?.click();
  };

  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);

  return (
    <div className="space-y-3">
      <div>
        <p className="text-sm font-medium text-[#152536]">
          Fichiers d’empreinte numérique (STL)
        </p>
        <p className="mt-0.5 text-xs text-[#66798c]">
          Déposez vos scans intra-oraux (.stl, .ply, .obj ou archive .zip) : ils seront
          automatiquement ajoutés en pièces jointes à l’e-mail.
        </p>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={handleOpenPicker}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleOpenPicker();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        aria-label="Déposer ou sélectionner vos fichiers STL"
        className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3bb0b5] ${
          isDragging
            ? 'border-[#1f8286] bg-[#3bb0b5]/10'
            : 'border-[#b9cad6] bg-[#f4f7f9]/60 hover:border-[#082a4e]/50 hover:bg-[#f4f7f9]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".stl,.ply,.obj,.zip"
          onChange={handleInputChange}
          className="sr-only"
          tabIndex={-1}
        />

        <UploadCloud
          className={`h-7 w-7 ${isDragging ? 'text-[#1f8286]' : 'text-[#4a5d70]'}`}
          aria-hidden="true"
        />
        <p className="mt-2.5 text-sm font-medium text-[#082a4e]">
          Glissez-déposez vos fichiers STL ici
        </p>
        <p className="mt-1 text-xs text-[#66798c]">
          ou{' '}
          <span className="font-semibold text-[#1f8286] underline underline-offset-2">
            parcourez votre ordinateur
          </span>
        </p>
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {errorMessage}
        </p>
      )}

      {files.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-[#dce5ec] bg-white">
          <div className="flex items-center justify-between border-b border-[#ebf1f5] bg-[#f4f7f9]/60 px-3.5 py-2 text-xs">
            <span className="font-medium text-[#082a4e]">
              {files.length} {files.length > 1 ? 'fichiers joints' : 'fichier joint'}
            </span>
            <span className="font-mono tabular-nums text-[#66798c]">
              {formatFileSize(totalBytes)}
            </span>
          </div>

          <ul className="divide-y divide-[#ebf1f5]">
            {files.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileBox
                    className="h-4 w-4 shrink-0 text-[#1f8286]"
                    aria-hidden="true"
                  />
                  <span className="truncate text-sm font-medium text-[#152536]">
                    {item.name}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs tabular-nums text-[#66798c]">
                    {formatFileSize(item.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Retirer le fichier ${item.name}`}
                    className="rounded p-1 text-[#66798c] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <p className="border-t border-[#ebf1f5] bg-[#f4f7f9]/40 px-3.5 py-2 text-[11px] leading-relaxed text-[#4a5d70]">
            Ces fichiers seront automatiquement ajoutés en pièces jointes à l’e-mail envoyé
            directement au laboratoire (max. 20 Mo par fichier, 22 Mo au total).
          </p>
        </div>
      )}
    </div>
  );
}
