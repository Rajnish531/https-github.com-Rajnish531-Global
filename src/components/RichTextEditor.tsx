import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Languages,
  Link2,
  List,
  ListOrdered,
  Quote,
  RemoveFormatting,
  Sparkles,
  Underline,
  X,
} from 'lucide-react';
import { aiRewriteText, type RewriteMode } from '../utils/aiClient';
import { isSafeUrl, sanitizeHtml } from '../utils/sanitizeHtml';
import { MediaManagerPanel } from './MediaManagerPanel';

interface RichTextEditorProps {
  value: string;
  onChange: (cleanHtml: string) => void;
  placeholder?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your article content here...',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const cleanIncoming = sanitizeHtml(value || '');
    if (el.innerHTML !== cleanIncoming) {
      el.innerHTML = cleanIncoming;
    }
  }, [value]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    onChange(sanitizeHtml(el.innerHTML));
  };

  const exec = (cmd: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    emitChange();
  };

  const handleInsertLink = () => {
    const url = linkUrl.trim();
    if (!isSafeUrl(url, false)) {
      setAiError('Please enter a valid http/https/mailto URL.');
      return;
    }
    exec('createLink', url);
    setLinkModalOpen(false);
    setLinkUrl('https://');
    setAiError('');
  };

  const handleAiRewrite = async (mode: RewriteMode) => {
    const current = editorRef.current?.innerHTML?.trim() || '';
    if (!current) {
      setAiError('Write some content first before using AI rewrite or translation.');
      return;
    }
    setAiBusy(true);
    setAiError('');
    try {
      const result = await aiRewriteText(current, mode);
      const clean = sanitizeHtml(result);
      if (editorRef.current) {
        editorRef.current.innerHTML = clean;
      }
      onChange(clean);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI rewrite failed.');
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <div className="border border-light-outline-variant rounded-[6px] overflow-hidden bg-white">
      {/* Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-light-surface-container-low border-b border-light-outline-variant/60">
        <button
          type="button"
          onClick={() => exec('formatBlock', '<h2>')}
          title="Heading 2"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', '<h3>')}
          title="Heading 3"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Heading3 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', '<p>')}
          title="Paragraph"
          className="px-2 py-1 rounded-[4px] hover:bg-white text-xs font-bold text-light-primary cursor-pointer"
        >
          P
        </button>
        <span className="w-px h-5 bg-light-outline-variant/80 mx-1" />
        <button
          type="button"
          onClick={() => exec('bold')}
          title="Bold"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('italic')}
          title="Italic"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('underline')}
          title="Underline"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Underline className="w-4 h-4" />
        </button>
        <span className="w-px h-5 bg-light-outline-variant/80 mx-1" />
        <button
          type="button"
          onClick={() => exec('insertUnorderedList')}
          title="Bullet List"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('insertOrderedList')}
          title="Numbered List"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('formatBlock', '<blockquote>')}
          title="Quote"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Quote className="w-4 h-4" />
        </button>
        <span className="w-px h-5 bg-light-outline-variant/80 mx-1" />
        <button
          type="button"
          onClick={() => setLinkModalOpen(true)}
          title="Insert Link"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setMediaModalOpen(true)}
          title="Insert Image from Media Manager"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <ImageIcon className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => exec('removeFormat')}
          title="Clear Formatting"
          className="p-1.5 rounded-[4px] hover:bg-white text-light-primary cursor-pointer"
        >
          <RemoveFormatting className="w-4 h-4" />
        </button>

        {/* AI Grammar / Rewrite / Translate Strip */}
        <div className="ml-auto flex flex-wrap items-center gap-1 pt-1 sm:pt-0">
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => void handleAiRewrite('professional')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] bg-light-secondary-container text-light-primary text-[11px] font-bold hover:bg-light-secondary hover:text-white disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            {aiBusy ? 'Working...' : 'Polish'}
          </button>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => void handleAiRewrite('grammar')}
            className="px-2 py-1 rounded-[4px] border border-light-outline-variant bg-white text-[11px] font-semibold text-light-primary hover:bg-light-surface disabled:opacity-50 cursor-pointer"
          >
            Fix Grammar
          </button>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => void handleAiRewrite('to-hindi')}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-[4px] border border-light-outline-variant bg-white text-[11px] font-semibold text-light-primary hover:bg-light-surface disabled:opacity-50 cursor-pointer"
          >
            <Languages className="w-3 h-3 text-light-secondary" />
            Hindi
          </button>
          <button
            type="button"
            disabled={aiBusy}
            onClick={() => void handleAiRewrite('to-english')}
            className="px-2 py-1 rounded-[4px] border border-light-outline-variant bg-white text-[11px] font-semibold text-light-primary hover:bg-light-surface disabled:opacity-50 cursor-pointer"
          >
            English
          </button>
        </div>
      </div>

      {aiError && (
        <div className="px-3 py-2 bg-light-error-container/50 border-b border-light-error/20 text-[11px] font-semibold text-light-error">
          {aiError}
        </div>
      )}

      {/* Editable Content Area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={emitChange}
        data-placeholder={placeholder}
        className="min-h-[220px] max-h-[420px] overflow-y-auto p-4 text-sm text-light-on-surface leading-relaxed focus:outline-none [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-light-primary [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-light-primary [&_h3]:mt-3 [&_h3]:mb-1.5 [&_p]:mb-2.5 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-2.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-2.5 [&_blockquote]:border-l-4 [&_blockquote]:border-light-secondary [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-light-on-surface-variant [&_blockquote]:my-3 [&_a]:text-light-secondary [&_a]:underline [&_img]:rounded-[6px] [&_img]:max-w-full [&_img]:my-3 empty:before:content-[attr(data-placeholder)] empty:before:text-light-outline"
      />

      {/* Insert Link Mini-Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-[70] bg-light-primary/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-[8px] border border-light-outline-variant p-5 w-full max-w-sm space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-light-primary">Insert Link</h4>
              <button type="button" onClick={() => setLinkModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-light-on-surface-variant" />
              </button>
            </div>
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://www.globalinfosofts.com"
              className="w-full rounded-[4px] text-sm bg-white"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-light-on-surface-variant cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleInsertLink}
                className="px-4 py-1.5 bg-light-primary text-white text-xs font-bold rounded-[4px] cursor-pointer"
              >
                Insert
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insert Image from Media Manager Modal */}
      {mediaModalOpen && (
        <div
          className="fixed inset-0 z-[70] bg-light-primary/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMediaModalOpen(false);
          }}
        >
          <div className="bg-light-surface rounded-[10px] border border-light-outline-variant w-full max-w-4xl max-h-[85vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-light-primary">
                Insert Image from Media Manager
              </h4>
              <button type="button" onClick={() => setMediaModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-light-on-surface-variant" />
              </button>
            </div>
            <MediaManagerPanel
              compact
              onSelect={(asset) => {
                if (editorRef.current) {
                  editorRef.current.focus();
                  const img = document.createElement('img');
                  img.src = asset.url;
                  img.alt = asset.alt;
                  const sel = window.getSelection();
                  if (sel && sel.rangeCount > 0 && editorRef.current.contains(sel.anchorNode)) {
                    const range = sel.getRangeAt(0);
                    range.insertNode(img);
                    range.collapse(false);
                  } else {
                    editorRef.current.appendChild(img);
                  }
                  emitChange();
                }
                setMediaModalOpen(false);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
