import type { ReactNode } from 'react';
import { ProfileImage } from './ProfileImage';
import type { RichDoc, RichNode } from './schema';

const ALIGN: Record<string, string> = { center: 'text-center', right: 'text-right' };

function marks(node: RichNode, children: ReactNode): ReactNode {
  let out = children;
  for (const mark of node.marks ?? []) {
    if (mark.type === 'bold') out = <strong>{out}</strong>;
    else if (mark.type === 'italic') out = <em>{out}</em>;
    else if (mark.type === 'underline') out = <u>{out}</u>;
    else if (mark.type === 'strike') out = <s>{out}</s>;
    else if (mark.type === 'code') out = <code>{out}</code>;
  }
  return out;
}

function render(node: RichNode, key: number): ReactNode {
  const kids = (node.content ?? []).map((child, i) => render(child, i));
  const align = ALIGN[String(node.attrs?.textAlign ?? '')] ?? '';
  switch (node.type) {
    case 'text':
      return <span key={key}>{marks(node, node.text ?? '')}</span>;
    case 'paragraph':
      return kids.length === 0 ? (
        <p key={key} className="min-h-[1em]" />
      ) : (
        <p key={key} className={align}>
          {kids}
        </p>
      );
    case 'heading': {
      const Tag = node.attrs?.level === 3 ? 'h4' : 'h3';
      return (
        <Tag key={key} className={align}>
          {kids}
        </Tag>
      );
    }
    case 'bulletList':
      return <ul key={key}>{kids}</ul>;
    case 'orderedList':
      return <ol key={key}>{kids}</ol>;
    case 'listItem':
      return <li key={key}>{kids}</li>;
    case 'blockquote':
      return <blockquote key={key}>{kids}</blockquote>;
    case 'horizontalRule':
      return <hr key={key} />;
    case 'hardBreak':
      return <br key={key} />;
    case 'image':
      return typeof node.attrs?.imageId === 'string' ? (
        <ProfileImage key={key} id={node.attrs.imageId} />
      ) : null;
    default:
      return null; // un nœud inconnu n'est jamais affiché
  }
}

/**
 * Affiche un document de profil. Aucun HTML n'est jamais injecté : chaque nœud est reconstruit
 * à partir d'une liste blanche, et un nœud inconnu est ignoré.
 */
export function RichTextView({ doc }: { doc: RichDoc }) {
  return <div className="rich">{(doc.content ?? []).map((node, i) => render(node, i))}</div>;
}
