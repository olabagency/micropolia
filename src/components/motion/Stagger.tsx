import { motion, type HTMLMotionProps } from 'motion/react';
import type { ReactNode } from 'react';

const list = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' as const } },
};

/** Liste dont les éléments arrivent l'un après l'autre. Sans mouvement si le système le demande. */
export function StaggerList({
  children,
  ...props
}: { children: ReactNode } & HTMLMotionProps<'ul'>) {
  return (
    <motion.ul variants={list} initial="hidden" animate="show" {...props}>
      {children}
    </motion.ul>
  );
}

export function StaggerItem({
  children,
  ...props
}: { children: ReactNode } & HTMLMotionProps<'li'>) {
  return (
    <motion.li variants={item} {...props}>
      {children}
    </motion.li>
  );
}
