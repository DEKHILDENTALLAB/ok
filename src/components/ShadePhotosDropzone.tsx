import { type ChangeEvent, type DragEvent, useEffect, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { formatFileSize } from './StlDropzone';

export interface AttachedShadePhoto {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  previewUrl: string;
}

const ACCEPTED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];

interface VitaShadeOption {
  code: string;
  swatch: string;
}

interface VitaShadeGroup {
  label: string;
  shades: VitaShadeOption[];
}

const VITA_LUMIN_VACUUM_GROUPS: VitaShadeGroup[] = [
  {
    label: 'A — Brun-rougeâtre',
    shades: [
      { code: 'A1', swatch: '#efe8d5' },
      { code: 'A2', swatch: '#e8d9b9' },
      { code: 'A3', swatch: '#e0c99e' },
      { code: 'A3.5', swatch: '#d6ba88' },
      { code: 'A4', swatch: '#c7a470' },
    ],
  },
  {
    label: 'B — Jaune-rougeâtre',
    shades: [
      { code: 'B1', swatch: '#f2eedf' },
      { code: 'B2', swatch: '#ebe0bc' },
      { code: 'B3', swatch: '#e2cf98' },
      { code: 'B4', swatch: '#d7be7f' },
    ],
  },
  {
    label: 'C — Grisâtre',
    shades: [
      { code: 'C1', swatch: '#e3e0d3' },
      { code: 'C2', swatch: '#d6cfba' },
      { code: 'C3', swatch: '#c7bda3' },
      { code: 'C4', swatch: '#b3a589' },
    ],
  },
  {
    label: 'D — Gris-rougeâtre',
    shades: [
      { code: 'D2', swatch: '#e2d9c9' },
      { code: 'D3', swatch: '#d9ccb2' },
      { code: 'D4', swatch: '#cdc0a2' },
    ],
  },
];

function findVitaSwatch(code: string): string | null {
  for (const group of VITA_LUMIN_VACUUM_GROUPS) {
    const match = group.shades.find((s) => s.code === code);
    if (match) return match.swatch;
  }
  return null;
}

function isAcceptedImage(file: File): boolean {
  const lower = file.name.toLowerCase();
  return ACCEPTED_IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

interface ShadePhotosDropzoneProps {
  shadeCode: string;
  onShadeCodeChange: (value: string) => void;
  photos: AttachedShadePhoto[];
  onChange: (photos: AttachedShadePhoto[]) => void;
}

export function ShadePhotosDropzone({
  shadeCode,
  onShadeCodeChange,
  photos,
  onChange,
}: ShadePhotosDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const photosRef = useRef<AttachedShadePhoto[]>(photos);
  photosRef.current = photos;

  useEffect(() => {
    return () => {
      for (const p of photosRef.current) {
        URL.revokeObjectURL(p.previewUrl);
      }
    };
  }, []);

  const appendFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;

    const rejected: string[] = [];
    const next: AttachedShadePhoto[] = [...photos];

    for (const file of Array.from(incoming)) {
      if (!isAcceptedImage(file)) {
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
        previewUrl: URL.createObjectURL(file),
      });
    }

    onChange(next);

    if (rejected.length > 0) {
      setErrorMessage(
        `Format non pris en charge (${rejected.join(', ')}). Déposez des images JPG, PNG, WEBP ou HEIC.`
      );
    } else {
      setErrorMessage(null);
    }
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    appendFiles(e.target.files);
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
    const target = photos.find((p) => p.id === id);
    if (target) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onChange(photos.filter((p) => p.id !== id));
    if (errorMessage) setErrorMessage(null);
  };

  const handleOpenPicker = () => {
    inputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#152536]">Photos de teinte</p>
          <p className="mt-0.5 text-xs text-[#66798c]">
            Ajoutez vos clichés avec teintier (JPG, PNG, WEBP ou HEIC) : ils seront
            automatiquement ajoutés en pièces jointes à l’e-mail.
          </p>
        </div>

        <div className="w-full sm:w-52 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="contact-shade-code"
              className="block text-xs font-medium text-[#4a5d70]"
            >
              Teinte VITA Lumin Vacuum
            </label>
            {findVitaSwatch(shadeCode) && (
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm border border-[#8ea0b2]/70"
                style={{ backgroundColor: findVitaSwatch(shadeCode) ?? undefined }}
                aria-hidden="true"
                title={`Aperçu teinte ${shadeCode}`}
              />
            )}
          </div>
          <select
            id="contact-shade-code"
            value={shadeCode}
            onChange={(e) => onShadeCodeChange(e.target.value)}
            className="mt-1 h-9 w-full rounded-md border border-[#dce5ec] bg-white px-2.5 text-sm text-[#152536] focus:border-[#082a4e] focus:outline-none focus:ring-2 focus:ring-[#3bb0b5]/30 cursor-pointer"
          >
            <option value="">Choisir une teinte…</option>
            {VITA_LUMIN_VACUUM_GROUPS.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.shades.map((shade) => (
                  <option key={shade.code} value={shade.code}>
                    {shade.code}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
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
        aria-label="Déposer ou sélectionner vos photos de teinte"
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
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif"
          onChange={handleInputChange}
          className="sr-only"
          tabIndex={-1}
        />

        <Camera
          className={`h-7 w-7 ${isDragging ? 'text-[#1f8286]' : 'text-[#4a5d70]'}`}
          aria-hidden="true"
        />
        <p className="mt-2.5 text-sm font-medium text-[#082a4e]">
          Glissez-déposez vos photos de teinte ici
        </p>
        <p className="mt-1 text-xs text-[#66798c]">
          ou{' '}
          <span className="font-semibold text-[#1f8286] underline underline-offset-2">
            sélectionnez des images
          </span>
        </p>
      </div>

      {errorMessage && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {errorMessage}
        </p>
      )}

      {photos.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-[#dce5ec] bg-white">
          <div className="flex items-center justify-between border-b border-[#ebf1f5] bg-[#f4f7f9]/60 px-3.5 py-2 text-xs">
            <span className="font-medium text-[#082a4e]">
              {photos.length} {photos.length > 1 ? 'photos sélectionnées' : 'photo sélectionnée'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 p-3 sm:grid-cols-3">
            {photos.map((photo) => (
              <div
                key={photo.id}
                className="group relative overflow-hidden rounded-md border border-[#dce5ec] bg-[#f4f7f9]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#ebf1f5]">
                  <img
                    src={photo.previewUrl}
                    alt={`Aperçu photo de teinte : ${photo.name}`}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-[#152536]">{photo.name}</p>
                    <p className="font-mono text-[10px] tabular-nums text-[#66798c]">
                      {formatFileSize(photo.sizeBytes)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(photo.id)}
                    aria-label={`Retirer la photo ${photo.name}`}
                    className="shrink-0 rounded p-1 text-[#66798c] hover:bg-red-50 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="border-t border-[#ebf1f5] bg-[#f4f7f9]/40 px-3.5 py-2 text-[11px] leading-relaxed text-[#4a5d70]">
            Ces photos seront automatiquement ajoutées en pièces jointes à l’e-mail envoyé
            directement au laboratoire (max. 20 Mo par fichier, 22 Mo au total).
          </p>
        </div>
      )}
    </div>
  );
}
