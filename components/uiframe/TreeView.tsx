/* UIFrame. MIT licence. */
"use client";

import { useId, useMemo, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, File01Icon, Folder01Icon, Folder02Icon } from "@hugeicons/core-free-icons";
import { cx, glyph, springs, useControllable, useRoving, useReducedMotion } from "./core";
import css from "./TreeView.module.css";

export type TreeViewNode = {
  /** Unique across the whole tree. */
  id: string;
  label: string;
  /** Replaces the default folder or file icon. */
  icon?: ReactNode;
  /** Quiet content at the end of the row, such as a count. */
  trailing?: ReactNode;
  /** A node with a children array is a folder, even when the array is empty. */
  children?: TreeViewNode[];
};

export type TreeViewProps = {
  nodes: TreeViewNode[];
  /** Accessible name of the tree. */
  label: string;
  /** Id of the selected node. */
  value?: string | null;
  defaultValue?: string | null;
  onChange?: (id: string | null) => void;
  /** Ids of the open folders. */
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (ids: string[]) => void;
  /** Called with the full node when a row is clicked or activated. */
  onOpen?: (node: TreeViewNode) => void;
  /** Drops the edge and background, for use inside another surface. */
  flush?: boolean;
  className?: string;
};

type Shared = {
  uid: string;
  open: Set<string>;
  selected: string | null;
  stop: string | undefined;
  calm: boolean;
  activate: (node: TreeViewNode) => void;
  visit: (id: string) => void;
};

const items = "[role='treeitem']:not([inert] *)";

/** The ids of every row on screen, top to bottom. */
function visibleIds(nodes: TreeViewNode[], open: Set<string>): string[] {
  return nodes.flatMap(node => [node.id, ...(node.children && open.has(node.id) ? visibleIds(node.children, open) : [])]);
}

function locate(siblings: TreeViewNode[], id: string): { node: TreeViewNode; siblings: TreeViewNode[] } | null {
  for (const node of siblings) {
    if (node.id === id) return { node, siblings };
    const inner = node.children && locate(node.children, id);
    if (inner) return inner;
  }
  return null;
}

export function TreeView({
  nodes, label, value, defaultValue = null, onChange, expanded, defaultExpanded = [], onExpandedChange,
  onOpen, flush = false, className
}: TreeViewProps) {
  const uid = useId();
  const calm = useReducedMotion() ?? false;
  const [selected, setSelected] = useControllable<string | null>(value, defaultValue, onChange);
  const [openIds, setOpenIds] = useControllable(expanded, defaultExpanded, onExpandedChange);
  const [visited, setVisited] = useState<string | null>(null);
  const open = useMemo(() => new Set(openIds), [openIds]);
  const visible = useMemo(() => visibleIds(nodes, open), [nodes, open]);
  const rove = useRoving({ selector: items, loop: false, typeahead: true });

  // One row is in the tab order: the last one visited, else the selected one, else the first.
  const stop = [visited, selected].find((id): id is string => id != null && visible.includes(id)) ?? visible[0];

  function toggle(node: TreeViewNode) {
    if (!node.children) return;
    setOpenIds(open.has(node.id) ? openIds.filter(id => id !== node.id) : [...openIds, node.id]);
  }
  function activate(node: TreeViewNode) {
    setSelected(node.id);
    setVisited(node.id);
    toggle(node);
    onOpen?.(node);
  }

  function key(event: KeyboardEvent<HTMLUListElement>) {
    const row = event.target as HTMLElement;
    const found = row.dataset.id === undefined ? null : locate(nodes, row.dataset.id);
    if (!found || event.metaKey || event.ctrlKey || event.altKey) return;
    const { node, siblings } = found;
    const isOpen = !!node.children && open.has(node.id);
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (node.children && !isOpen) toggle(node);
      else if (isOpen) row.querySelector<HTMLElement>(items)?.focus();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (isOpen) toggle(node);
      else row.parentElement?.closest<HTMLElement>("[role='treeitem']")?.focus();
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate(node);
    } else if (event.key === "*") {
      event.preventDefault();
      setOpenIds([...new Set([...openIds, ...siblings.filter(item => item.children).map(item => item.id)])]);
    } else rove(event);
  }

  const shared: Shared = { uid, open, selected, stop, calm, activate, visit: setVisited };
  return (
    <ul role="tree" aria-label={label} className={cx(css.tree, flush && css.flush, className)} onKeyDown={key}>
      {nodes.map((node, index) => (
        <TreeNode key={node.id} node={node} level={1} position={index + 1} count={nodes.length} shared={shared} />
      ))}
    </ul>
  );
}

function TreeNode({ node, level, position, count, shared }: {
  node: TreeViewNode; level: number; position: number; count: number; shared: Shared;
}) {
  const { uid, open, selected, stop, calm } = shared;
  const folder = node.children !== undefined;
  const isOpen = folder && open.has(node.id);
  const chosen = selected === node.id;
  const name = `${uid}-${node.id}`;
  return (
    <li
      role="treeitem"
      data-id={node.id}
      aria-labelledby={name}
      aria-level={level}
      aria-posinset={position}
      aria-setsize={count}
      aria-expanded={folder ? isOpen : undefined}
      aria-selected={chosen}
      tabIndex={stop === node.id ? 0 : -1}
      className={css.node}
      style={{ "--level": level - 1 } as CSSProperties}
      onFocus={event => { if (event.target === event.currentTarget) shared.visit(node.id); }}
    >
      <div className={css.row} data-chosen={chosen || undefined} title={node.label} onClick={() => shared.activate(node)}>
        {chosen && (
          <motion.span
            layoutId={`${uid}-chosen`}
            className={css.highlight}
            style={{ borderRadius: 12 }}
            transition={calm ? { duration: 0 } : springs.move}
          />
        )}
        <span className={css.arrow} data-open={isOpen || undefined}>
          {folder && <HugeiconsIcon icon={ArrowRight01Icon} {...glyph} size={14} strokeWidth={1.8} />}
        </span>
        <span className={css.icon} aria-hidden="true">
          {node.icon ?? <HugeiconsIcon icon={folder ? (isOpen ? Folder02Icon : Folder01Icon) : File01Icon} {...glyph} />}
        </span>
        <span id={name} className={css.label}>{node.label}</span>
        {node.trailing != null && <span className={css.trailing}>{node.trailing}</span>}
      </div>
      <AnimatePresence initial={false}>
        {isOpen && node.children!.length > 0 && (
          <Branch key="branch" calm={calm}>
            {node.children!.map((child, index) => (
              <TreeNode key={child.id} node={child} level={level + 1} position={index + 1} count={node.children!.length} shared={shared} />
            ))}
          </Branch>
        )}
      </AnimatePresence>
    </li>
  );
}

/** The children of an open folder. While it closes it is inert, so focus never lands on a row that is leaving. */
function Branch({ calm, children }: { calm: boolean; children: ReactNode }) {
  const present = useIsPresent();
  return (
    <motion.ul
      role="group"
      inert={!present}
      className={css.branch}
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={calm ? { duration: 0 } : { height: springs.move, opacity: { duration: .14 } }}
    >{children}</motion.ul>
  );
}

export default TreeView;
