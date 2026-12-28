import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ImagePlus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { MediaAsset } from '../types';
import { aiGenerateAltText } from '../utils/aiClient';

interface MediaManagerPanelProps {
  /** When provided, displays a Select button on each asset to pick it inside editors. */
  onSelect?: (asset: MediaAsset) => void;
  compact?: boolean;
}

/**
 * Automatically resizes and compresses uploaded raster images in the browser
 * so users never have to worry about file size or format.
 */
function compressImageFile(file: File): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
        resolve({ dataUrl: result, mimeType: file.type || 'image/png' });
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const maxWidth = 1280;
        const maxHeight = 960;
        let { width, height } = img;
        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: result, mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const webpUrl = canvas.toDataURL('image/webp', 0.82);
        if (webpUrl.startsWith('data:image/webp')) {
          resolve({ dataUrl: webpUrl, mimeType: 'image/webp' });
        } else {
          resolve({ dataUrl: canvas.toDataURL('image/jpeg', 0.82), mimeType: 'image/jpeg' });
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const MediaManagerPanel: React.FC<MediaManagerPanelProps> = ({ onSelect, compact }) => {
  const { mediaLibrary, addMediaAsset, updateMediaAsset, deleteMediaAsset } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | MediaAsset['category']>('all');
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [aiBusyId, setAiBusyId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mediaLibrary.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.alt.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [mediaLibrary, search, category]);

  const handleFiles = async (files: FileList | null, replaceId?: string | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg('');
    setStatusMsg('');
    setUploading(true);
    try {
      const list = Array.from(files);
      for (const file of list) {
        if (!file.type.startsWith('image/')) {
          setErrorMsg('Please drop or select image files (JPG, PNG, WebP, GIF, SVG).');
          continue;
        }
        const { dataUrl, mimeType } = await compressImageFile(file);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
        if (replaceId) {
          updateMediaAsset(replaceId, {
            url: dataUrl,
            mimeType,
            name: cleanName || 'Updated Image',
            uploadedAt: new Date().toISOString().slice(0, 10),
          });
          setStatusMsg('Image replaced and auto-optimized.');
        } else {
          addMediaAsset({
            name: cleanName || 'Uploaded Image',
            url: dataUrl,
            alt: cleanName || 'Global Infosoft visual asset',
            category: 'uploaded',
            mimeType,
          });
          setStatusMsg(`Uploaded & optimized ${list.length} image${list.length > 1 ? 's' : ''}.`);
        }
      }
      setTimeout(() => setStatusMsg(''), 3500);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      replaceTargetRef.current = null;
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleCopyUrl = async (asset: MediaAsset) => {
    try {
      await navigator.clipboard.writeText(asset.url);
      setCopiedId(asset.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setErrorMsg('Could not copy URL automatically.');
    }
  };

  const handleAiAlt = async (asset: MediaAsset) => {
    setAiBusyId(asset.id);
    setErrorMsg('');
    try {
      const alt = await aiGenerateAltText(
        asset.name,
        asset.url.startsWith('data:image/') ? asset.url : undefined
      );
      if (alt) {
        updateMediaAsset(asset.id, { alt });
        setStatusMsg(`AI SEO alt-text updated for "${asset.name}".`);
        setTimeout(() => setStatusMsg(''), 3000);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not generate alt-text.');
    } finally {
      setAiBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-[10px] border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
          dragOver
            ? 'border-light-secondary bg-light-secondary-container/30'
            : 'border-light-outline-variant bg-white hover:border-light-secondary/60'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files, replaceTargetRef.current)}
        />

        <div className="w-12 h-12 rounded-full bg-light-secondary-container/60 text-light-secondary flex items-center justify-center mx-auto mb-3">
          {uploading ? (
            <RefreshCw className="w-5 h-5 animate-spin" />
          ) : (
            <UploadCloud className="w-6 h-6" />
          )}
        </div>
        <h3 className="text-sm font-bold text-light-primary">
          {uploading ? 'Optimizing & saving images...' : 'Drag & drop images here to upload'}
        </h3>
        <p className="text-xs text-light-on-surface-variant mt-1 max-w-md mx-auto">
          Supports JPG, PNG, WebP, GIF, and SVG. Large photos are automatically resized and
          compressed so you never worry about file size or format.
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-light-primary text-white text-xs font-bold rounded-[4px] hover:bg-light-primary-container transition-colors cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
          Choose Images
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-[6px] bg-success/10 border border-success/30 px-4 py-2.5 text-xs font-semibold text-success">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-[6px] bg-light-error-container/50 border border-light-error/30 px-4 py-2.5 text-xs font-semibold text-light-error">
          {errorMsg}
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'uploaded', 'service', 'industry', 'hero', 'brand'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-[11px] font-bold rounded-[4px] border capitalize transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-light-primary text-white border-light-primary'
                  : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:border-light-primary/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search media..."
            className="w-full rounded-[4px] text-xs bg-white !pl-8 py-1.5"
          />
        </div>
      </div>

      {/* Media Gallery Grid */}
      <div
        className={`grid gap-4 ${
          compact ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
        }`}
      >
        {filtered.map((asset) => (
          <div
            key={asset.id}
            className="bg-white border border-light-outline-variant/70 rounded-[8px] overflow-hidden flex flex-col"
          >
            <div className="aspect-[16/10] bg-light-surface-container-low overflow-hidden relative group">
              <img
                src={asset.url}
                alt={asset.alt}
                className={
                  asset.category === 'brand'
                    ? 'w-full h-full object-contain p-4 bg-white'
                    : 'w-full h-full object-cover'
                }
                loading="lazy"
              />
              {onSelect && (
                <button
                  type="button"
                  onClick={() => onSelect(asset)}
                  className="absolute inset-0 bg-light-primary/55 text-white text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  Use This Image
                </button>
              )}
            </div>

            <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-light-primary truncate" title={asset.name}>
                    {asset.name}
                  </div>
                  <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded-[4px] bg-light-surface-container-low text-light-on-surface-variant shrink-0">
                    {asset.category}
                  </span>
                </div>
                {!compact && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-semibold text-light-on-surface-variant">
                      SEO Alt-Text
                    </label>
                    <input
                      type="text"
                      value={asset.alt}
                      onChange={(e) => updateMediaAsset(asset.id, { alt: e.target.value })}
                      className="w-full rounded-[4px] text-[11px] bg-light-surface px-2 py-1"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-light-outline-variant/40">
                {onSelect ? (
                  <button
                    type="button"
                    onClick={() => onSelect(asset)}
                    className="w-full py-1.5 bg-light-primary text-white text-[11px] font-bold rounded-[4px] hover:bg-light-primary-container cursor-pointer"
                  >
                    Select Image
                  </button>
                ) : (
                  <>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void handleAiAlt(asset)}
                        disabled={aiBusyId === asset.id}
                        title="Generate SEO alt-text with AI"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-light-secondary-container/60 text-light-primary text-[10px] font-bold hover:bg-light-secondary-container disabled:opacity-50 cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3 text-light-secondary" />
                        {aiBusyId === asset.id ? '...' : 'AI Alt'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          replaceTargetRef.current = asset.id;
                          replaceInputRef.current?.click();
                        }}
                        title="Replace image"
                        className="p-1.5 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyUrl(asset)}
                        title="Copy image URL"
                        className="p-1.5 text-light-on-surface-variant hover:text-light-primary cursor-pointer"
                      >
                        {copiedId === asset.id ? (
                          <Check className="w-3.5 h-3.5 text-success" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    {confirmDeleteId === asset.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            deleteMediaAsset(asset.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-1 bg-light-error text-white text-[10px] font-bold rounded-[4px] cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="text-[10px] font-semibold text-light-on-surface-variant cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(asset.id)}
                        title="Delete image"
                        className="p-1.5 text-light-on-surface-variant hover:text-light-error cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-white border border-light-outline-variant/60 rounded-[8px] p-8 text-center text-xs text-light-on-surface-variant">
          No images match your filter.
        </div>
      )}
    </div>
  );
};
