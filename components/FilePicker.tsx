import React, { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';

interface FilePickerProps {
  label: string;
  hint: string;
  accept: string;
  kind: 'video' | 'image';
  icon: React.ReactNode;
  file: File | null;
  disabled: boolean;
  onPick: (file: File | null) => void;
  onError: (message: string) => void;
}

export const FilePicker: React.FC<FilePickerProps> = ({ label, hint, accept, kind, icon, file, disabled, onPick, onError }) => {
  const [dragging, setDragging] = useState(false);
  const preview = useMemo(() => (file && kind === 'image' ? URL.createObjectURL(file) : null), [file, kind]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const pick = (picked?: File) => {
    if (!picked || disabled) return;
    // Some systems report no type for valid files, so only reject a type that is clearly wrong.
    if (picked.type && !picked.type.startsWith(`${kind}/`)) {
      onError(`That file is not ${kind === 'video' ? 'a video' : 'an image'}.`);
      return;
    }
    onPick(picked);
  };

  return (
    <div className="relative">
      <label
        className={`drop flex items-center gap-4 rounded-2xl border-2 border-dashed p-5 pr-14 transition-colors ${
          disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-white'
        } ${dragging ? 'border-hook bg-neutral-900' : file ? 'border-solid border-neutral-600 bg-neutral-900' : 'border-neutral-700'}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept={accept}
          disabled={disabled}
          className="sr-only"
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = ''; // Lets the same file be picked again after removing it.
          }}
        />
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-800">
          {preview ? <img src={preview} alt="" className="size-full object-cover" /> : icon}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold">{label}</span>
          <span className="block truncate text-sm text-neutral-400">{file ? file.name : hint}</span>
        </span>
      </label>
      {file && !disabled && (
        <button
          onClick={() => onPick(null)}
          aria-label={`Remove ${file.name}`}
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-neutral-400 hover:bg-neutral-800 hover:text-white"
        >
          <X className="size-5" />
        </button>
      )}
    </div>
  );
};
