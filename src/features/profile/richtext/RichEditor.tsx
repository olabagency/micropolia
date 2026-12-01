import CharacterCount from '@tiptap/extension-character-count';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  type LucideIcon,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorMessage } from '../../../components/ui';
import { ImageStatusContext, ProfileImageNode } from './ImageNode';
import { ImageError, fileToWebpBase64 } from './resizeImage';
import { MAX_IMAGES, MAX_TEXT, docImageIds, type RichDoc } from './schema';

type Props = {
  initial: RichDoc;
  onChange: (doc: RichDoc) => void;
  /** Envoie une image (déjà réduite, en base64) et renvoie son identifiant. */
  uploadImage: (base64: string) => Promise<string>;
  /** État de modération de mes images, par identifiant. */
  imageStatus: Record<string, string>;
};

type Tool = {
  key: string;
  icon: LucideIcon;
  run: (editor: Editor) => void;
  active?: (editor: Editor) => boolean;
};

const TOOLS: Tool[][] = [
  [
    {
      key: 'bold',
      icon: Bold,
      run: (e) => e.chain().focus().toggleBold().run(),
      active: (e) => e.isActive('bold'),
    },
    {
      key: 'italic',
      icon: Italic,
      run: (e) => e.chain().focus().toggleItalic().run(),
      active: (e) => e.isActive('italic'),
    },
    {
      key: 'underline',
      icon: Underline,
      run: (e) => e.chain().focus().toggleUnderline().run(),
      active: (e) => e.isActive('underline'),
    },
    {
      key: 'strike',
      icon: Strikethrough,
      run: (e) => e.chain().focus().toggleStrike().run(),
      active: (e) => e.isActive('strike'),
    },
  ],
  [
    {
      key: 'h2',
      icon: Heading2,
      run: (e) => e.chain().focus().toggleHeading({ level: 2 }).run(),
      active: (e) => e.isActive('heading', { level: 2 }),
    },
    {
      key: 'h3',
      icon: Heading3,
      run: (e) => e.chain().focus().toggleHeading({ level: 3 }).run(),
      active: (e) => e.isActive('heading', { level: 3 }),
    },
    {
      key: 'bullets',
      icon: List,
      run: (e) => e.chain().focus().toggleBulletList().run(),
      active: (e) => e.isActive('bulletList'),
    },
    {
      key: 'numbers',
      icon: ListOrdered,
      run: (e) => e.chain().focus().toggleOrderedList().run(),
      active: (e) => e.isActive('orderedList'),
    },
    {
      key: 'quote',
      icon: Quote,
      run: (e) => e.chain().focus().toggleBlockquote().run(),
      active: (e) => e.isActive('blockquote'),
    },
    { key: 'rule', icon: Minus, run: (e) => e.chain().focus().setHorizontalRule().run() },
  ],
  [
    {
      key: 'left',
      icon: AlignLeft,
      run: (e) => e.chain().focus().setTextAlign('left').run(),
      active: (e) => e.isActive({ textAlign: 'left' }),
    },
    {
      key: 'center',
      icon: AlignCenter,
      run: (e) => e.chain().focus().setTextAlign('center').run(),
      active: (e) => e.isActive({ textAlign: 'center' }),
    },
    {
      key: 'right',
      icon: AlignRight,
      run: (e) => e.chain().focus().setTextAlign('right').run(),
      active: (e) => e.isActive({ textAlign: 'right' }),
    },
  ],
  [
    { key: 'undo', icon: Undo2, run: (e) => e.chain().focus().undo().run() },
    { key: 'redo', icon: Redo2, run: (e) => e.chain().focus().redo().run() },
  ],
];

/**
 * Éditeur de texte enrichi du profil : titres, gras, listes, citations, alignement, et images
 * collées, glissées ou choisies. Une image est réduite dans le navigateur puis envoyée au serveur.
 */
export function RichEditor({ initial, onChange, uploadImage, imageStatus }: Props) {
  const { t } = useTranslation();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: false,
        codeBlock: false,
        code: false,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
        alignments: ['left', 'center', 'right'],
      }),
      Placeholder.configure({ placeholder: t('profile.rich.placeholder') }),
      CharacterCount.configure({ limit: MAX_TEXT }),
      ProfileImageNode,
    ],
    content: initial,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: current }) => onChange(current.getJSON() as RichDoc),
    editorProps: {
      attributes: {
        class: 'rich min-h-60 px-4 py-3 outline-none',
        'aria-label': t('profile.rich.label'),
        role: 'textbox',
        'aria-multiline': 'true',
      },
      handlePaste: (_view, event) => {
        const files = [...(event.clipboardData?.files ?? [])].filter((file) =>
          file.type.startsWith('image/'),
        );
        if (files.length === 0) return false; // du texte : l'éditeur le nettoie lui-même
        event.preventDefault();
        void addImages(files);
        return true;
      },
      handleDrop: (_view, event) => {
        const files = [...(event.dataTransfer?.files ?? [])].filter((file) =>
          file.type.startsWith('image/'),
        );
        if (files.length === 0) return false;
        event.preventDefault();
        void addImages(files);
        return true;
      },
    },
  });

  async function addImages(files: File[]) {
    if (!editor) return;
    setError(null);
    setBusy(true);
    try {
      for (const file of files) {
        if (docImageIds(editor.getJSON() as RichDoc).length >= MAX_IMAGES) {
          setError(t('profile.rich.errors.tooMany', { max: MAX_IMAGES }));
          break;
        }
        const id = await uploadImage(await fileToWebpBase64(file));
        editor
          .chain()
          .focus()
          .insertContent({ type: 'image', attrs: { imageId: id } })
          .run();
      }
    } catch (failure) {
      const code =
        failure instanceof ImageError ? failure.code : (failure as { message?: string }).message;
      const known = [
        'not_image',
        'unreadable',
        'too_heavy',
        'too_many_images',
        'too_many_uploads',
        'image_too_large',
        'invalid_image',
      ];
      setError(
        t(
          `profile.rich.errors.${known.includes(String(code)) ? String(code) : 'unknown'}` as 'profile.rich.errors.unknown',
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  if (!editor) return null;
  const count = editor.storage.characterCount.characters() as number;

  return (
    <div className="grid gap-2">
      <div className="overflow-hidden rounded-control border border-field-line bg-field">
        <div
          role="toolbar"
          aria-label={t('profile.rich.toolbar')}
          className="flex flex-wrap gap-1 border-b border-line bg-page p-1.5"
        >
          {TOOLS.map((group, i) => (
            <div key={i} className="flex gap-0.5 border-r border-line pr-1.5 last:border-r-0">
              {group.map(({ key, icon: Icon, run, active }) => (
                <button
                  key={key}
                  type="button"
                  title={t(`profile.rich.tools.${key}` as 'profile.rich.tools.bold')}
                  aria-label={t(`profile.rich.tools.${key}` as 'profile.rich.tools.bold')}
                  aria-pressed={active ? active(editor) : undefined}
                  onClick={() => run(editor)}
                  className={`grid size-10 place-items-center rounded-control ${active?.(editor) ? 'bg-brand text-white' : 'text-ink hover:bg-card'}`}
                >
                  <Icon aria-hidden size={18} />
                </button>
              ))}
            </div>
          ))}
          <button
            type="button"
            disabled={busy}
            title={t('profile.rich.tools.image')}
            aria-label={t('profile.rich.tools.image')}
            onClick={() => fileInput.current?.click()}
            className="grid size-10 place-items-center rounded-control text-ink hover:bg-card disabled:opacity-50"
          >
            <ImagePlus aria-hidden size={18} />
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              void addImages([...(event.target.files ?? [])]);
              event.target.value = '';
            }}
          />
        </div>
        <ImageStatusContext.Provider value={imageStatus}>
          <EditorContent editor={editor} />
        </ImageStatusContext.Provider>
      </div>
      <p className="flex flex-wrap justify-between gap-2 text-sm text-muted">
        <span>{t('profile.rich.hint')}</span>
        <span aria-live="polite">
          {busy ? t('profile.rich.uploading') : t('profile.rich.count', { count, max: MAX_TEXT })}
        </span>
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
    </div>
  );
}
