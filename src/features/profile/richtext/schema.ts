/** Document du profil : le format de l'éditeur (ProseMirror), validé par le serveur nœud par nœud. */
export type RichNode = {
  type: string;
  content?: RichNode[];
  text?: string;
  marks?: { type: string }[];
  attrs?: Record<string, unknown>;
};
export type RichDoc = { type: 'doc'; content?: RichNode[] };

export const MAX_TEXT = 5000;
export const MAX_IMAGES = 6;
/** Côté maximal d'une image envoyée, en pixels, et poids visé, en octets. */
export const IMAGE_MAX_SIDE = 1024;
export const IMAGE_MAX_BYTES = 300_000;

export const isRichDoc = (value: unknown): value is RichDoc =>
  typeof value === 'object' &&
  value !== null &&
  (value as { type?: unknown }).type === 'doc' &&
  (((value as { content?: unknown }).content ?? []) as unknown) instanceof Array;

export const emptyDoc = (): RichDoc => ({ type: 'doc', content: [{ type: 'paragraph' }] });

/** Texte simple (ancien format) → document : un paragraphe par bloc séparé d'une ligne vide. */
export function docFromText(text: string): RichDoc {
  const blocks = text.split(/\n{2,}/).filter((block) => block.trim() !== '');
  if (blocks.length === 0) return emptyDoc();
  return {
    type: 'doc',
    content: blocks.map((block) => ({
      type: 'paragraph',
      content: block
        .split('\n')
        .flatMap((line, index) => [
          ...(index > 0 ? [{ type: 'hardBreak' }] : []),
          ...(line === '' ? [] : [{ type: 'text', text: line }]),
        ]),
    })),
  };
}

function walk(node: RichNode, visit: (node: RichNode) => void) {
  visit(node);
  node.content?.forEach((child) => walk(child, visit));
}

/** Identifiants des images d'un document, sans doublon, dans l'ordre. */
export function docImageIds(doc: RichDoc | null | undefined): string[] {
  const ids: string[] = [];
  if (!doc) return ids;
  walk(doc as RichNode, (node) => {
    const id = node.type === 'image' ? node.attrs?.imageId : undefined;
    if (typeof id === 'string' && !ids.includes(id)) ids.push(id);
  });
  return ids;
}

/** Texte brut d'un document, pour compter les caractères ou juger s'il est vide. */
export function docText(doc: RichDoc | null | undefined): string {
  const parts: string[] = [];
  if (doc) walk(doc as RichNode, (node) => node.type === 'text' && parts.push(node.text ?? ''));
  return parts.join(' ');
}

export const isDocEmpty = (doc: RichDoc | null | undefined) =>
  docText(doc).trim() === '' && docImageIds(doc).length === 0;

/** Dimensions après réduction : le plus grand côté ne dépasse pas `max`, jamais d'agrandissement. */
export function fitSize(width: number, height: number, max = IMAGE_MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}
