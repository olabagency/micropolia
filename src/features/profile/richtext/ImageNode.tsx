import { Node, mergeAttributes } from '@tiptap/core';
import { NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from '@tiptap/react';
import { createContext, useContext } from 'react';
import { useTranslation } from 'react-i18next';
import { ProfileImage } from './ProfileImage';

/** Dans l'éditeur, l'image montre son état de modération à son propriétaire. */
export const ImageStatusContext = createContext<Record<string, string>>({});

function ImageView({ node, selected }: NodeViewProps) {
  const { t } = useTranslation();
  const id = String(node.attrs.imageId);
  const status = useContext(ImageStatusContext)[id];
  return (
    <NodeViewWrapper
      className={`my-3 ${selected ? 'rounded-control ring-2 ring-link' : ''}`}
      data-drag-handle
    >
      <ProfileImage id={id} />
      {status === 'pending' && (
        <p className="mt-1 text-center text-xs text-muted">{t('profile.rich.pending')}</p>
      )}
      {status === 'rejected' && (
        <p className="mt-1 text-center text-xs font-semibold text-danger">
          {t('profile.rich.rejected')}
        </p>
      )}
    </NodeViewWrapper>
  );
}

/**
 * Image du profil : un bloc qui ne porte que l'identifiant d'une image déjà envoyée au serveur.
 * Jamais d'adresse externe : coller une image du web envoie une copie, après réduction.
 */
export const ProfileImageNode = Node.create({
  name: 'image',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes() {
    return { imageId: { default: null } };
  },
  parseHTML() {
    return [{ tag: 'img[data-image-id]' }];
  },
  renderHTML({ HTMLAttributes }) {
    return ['img', mergeAttributes({ 'data-image-id': HTMLAttributes.imageId })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(ImageView);
  },
});
