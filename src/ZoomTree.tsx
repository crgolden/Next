import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { easeCubicInOut, interpolateZoom, select, zoom, zoomIdentity, zoomTransform } from 'd3';
import type { HierarchyCircularNode, ZoomBehavior, ZoomTransform } from 'd3';
import { LoadError, loadTree } from './tree/load';
import type { LoadFailure, Row } from './tree/load';
import {
  bestFitTarget,
  chainUnderPoint,
  clockwise,
  isWorthDrawing,
  packTree,
  project,
  scaleExtent,
  transformFor,
} from './tree/layout';
import type { FreeArea } from './tree/layout';
import { levelMessage, nameOf, openedMessage } from './a11y/messages';
import { useAnnouncer } from './a11y/useAnnouncer';
import { useEscapeBack } from './a11y/useEscapeBack';
import { useReducedMotion } from './a11y/useReducedMotion';
import { focusNodeButton, focusTitle } from './a11y/focus';
import { Breadcrumb } from './chrome/Breadcrumb';
import { CaptionPanel, errorMessageId, failureKindAttribute, titleId } from './chrome/CaptionPanel';
import { ChildButtons } from './chrome/ChildButtons';
import { LiveRegion } from './chrome/LiveRegion';

const SPHERE_CLASSES =
  'absolute grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffffff_0%,#f0f0f0_35%,#cfcfcf_75%,#a8a8a8_100%)]';
const OPEN_LEAF_CLASSES = 'border-2 border-solid border-[CanvasText]';

const MIN_DURATION_MS = 400;
const MAX_DURATION_MS = 1500;
const DURATION_SCALE = 0.85;
const CLICK_DISTANCE_PX = 4;
const EDGE_GAP_PX = 8;
const WIDE_PANEL_PX = 340;
const STACK_BREAKPOINT_PX = 380;
const STACK_MIN_PX = 320;
const STACK_HEIGHT_SHARE = 0.7;
const STACK_HEIGHT_ALLOWANCE_PX = 100;
const HINTS_MIN_HEIGHT_PX = 480;
const LEAF_LABEL_MIN_PX = 16;
const LEAF_LABEL_SCALE = 0.12;
const LEAF_LABEL_MAX_PX = 32;
const LEAF_LABEL_WIDTH_SCALE = 1.4;

interface Props {
  readonly dataUrl: string;
}

type Node = HierarchyCircularNode<Row>;

interface Placed {
  readonly id: string;
  readonly label: string | null;
  readonly childCount: number;
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

type Intent =
  | { kind: 'title'; message: string | null }
  | { kind: 'node'; id: string; message: string | null };

const idOf = (node: Node): string => {
  const id = node.id;
  if (id === undefined) {
    throw new Error('Every packed node carries an id from stratify().path().');
  }
  return id;
};

const labelOf = (node: Node): string | null => node.data?.label ?? null;

const clamp = (low: number, value: number, high: number): number =>
  Math.min(high, Math.max(low, value));

export const ZoomTree = ({ dataUrl }: Props) => {
  const [root, setRoot] = useState<Node | null>(null);
  const [failure, setFailure] = useState<LoadFailure | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [closed, setClosed] = useState(true);
  const [stack, setStack] = useState(false);
  const [reduceMotion, toggleReduceMotion] = useReducedMotion();
  const [tick, setTick] = useState(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const crumbRef = useRef<HTMLElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const transformRef = useRef<ZoomTransform>(zoomIdentity);
  const zoomRef = useRef<ZoomBehavior<HTMLDivElement, unknown> | null>(null);
  const animatingRef = useRef(false);
  const pendingRelayoutRef = useRef(false);
  const movedRef = useRef(false);
  const intentRef = useRef<Intent | null>(null);

  const { announce, fallbackText } = useAnnouncer();

  useEffect(() => {
    let live = true;
    loadTree(dataUrl)
      .then((hierarchy) => {
        if (!live) {
          return;
        }
        const packed = packTree(hierarchy);
        setRoot(packed);
        setFocusId(idOf(packed));
      })
      .catch((cause: unknown) => {
        if (!live) {
          return;
        }
        setFailure(cause instanceof LoadError ? cause.failure : { kind: 'fetch' });
      });
    return () => {
      live = false;
    };
  }, [dataUrl]);

  const focusNode = useMemo<Node | null>(() => {
    if (!root || focusId === null) {
      return null;
    }
    return root.find((node) => node.id === focusId) ?? root;
  }, [root, focusId]);

  const freeArea = useCallback((): FreeArea => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const crumbHeight = crumbRef.current?.getBoundingClientRect().height ?? 0;
    const caption = captionRef.current?.getBoundingClientRect();
    const top = crumbHeight + EDGE_GAP_PX * 2;
    if (stack) {
      const captionHeight = caption?.height ?? 0;
      return {
        x: 0,
        y: top,
        width,
        height: Math.max(1, height - top - captionHeight - EDGE_GAP_PX),
      };
    }
    const left = (caption?.width ?? WIDE_PANEL_PX) + EDGE_GAP_PX * 2;
    return { x: left, y: top, width: Math.max(1, width - left), height: Math.max(1, height - top) };
  }, [stack]);

  const applyTransform = useCallback(
    (target: ZoomTransform, instant: boolean) => {
      const stage = stageRef.current;
      const behaviour = zoomRef.current;
      if (!stage || !behaviour) {
        return;
      }
      const selection = select<HTMLDivElement, unknown>(stage);
      if (instant || reduceMotion) {
        selection.call(behaviour.transform, target);
        return;
      }
      const current = zoomTransform(stage);
      const raw =
        interpolateZoom([current.x, current.y, current.k], [target.x, target.y, target.k])
          .duration * DURATION_SCALE;
      const duration = clamp(MIN_DURATION_MS, raw, MAX_DURATION_MS);
      animatingRef.current = true;
      selection
        .transition()
        .duration(duration)
        .ease(easeCubicInOut)
        .call(behaviour.transform, target)
        .on('end interrupt', () => {
          animatingRef.current = false;
          if (pendingRelayoutRef.current) {
            pendingRelayoutRef.current = false;
            setTick((value) => value + 1);
          }
        });
    },
    [reduceMotion],
  );

  useLayoutEffect(() => {
    const intent = intentRef.current;
    if (!intent) {
      return;
    }
    intentRef.current = null;
    if (intent.kind === 'title') {
      focusTitle(titleRef);
    } else {
      focusNodeButton(intent.id);
    }
    if (intent.message !== null) {
      announce(intent.message);
    }
  }, [announce, focusId, closed]);

  const open = useCallback(
    (node: Node) => {
      const openingRoot = node.parent === null && closed;
      intentRef.current = {
        kind: 'title',
        message: openingRoot
          ? openedMessage(nameOf(labelOf(node), idOf(node)), node.children?.length ?? 0)
          : null,
      };
      setFocusId(idOf(node));
      setClosed(false);
      applyTransform(transformFor(node, freeArea()), false);
    },
    [applyTransform, closed, freeArea],
  );

  const up = useCallback(() => {
    if (!root || !focusNode) {
      return;
    }
    if (focusNode.parent === null) {
      if (closed) {
        return;
      }
      intentRef.current = { kind: 'node', id: idOf(root), message: null };
      setClosed(true);
      applyTransform(transformFor(root, freeArea()), false);
      return;
    }
    const parent = focusNode.parent;
    intentRef.current = {
      kind: 'node',
      id: idOf(focusNode),
      message: levelMessage(
        nameOf(labelOf(parent), idOf(parent)),
        parent.depth,
        parent.children?.length ?? 0,
      ),
    };
    setFocusId(idOf(parent));
    setClosed(false);
    applyTransform(transformFor(parent, freeArea()), false);
  }, [applyTransform, closed, focusNode, freeArea, root]);

  const home = useCallback(() => {
    if (!root) {
      return;
    }
    intentRef.current = { kind: 'node', id: idOf(root), message: null };
    setFocusId(idOf(root));
    setClosed(true);
    applyTransform(transformFor(root, freeArea()), false);
  }, [applyTransform, freeArea, root]);

  useEscapeBack(up);

  const snap = useCallback(() => {
    if (!root || !focusNode) {
      return;
    }
    const t = transformRef.current;
    const area = freeArea();
    const centreX = t.invertX(area.x + area.width / 2);
    const centreY = t.invertY(area.y + area.height / 2);
    const candidates = [...focusNode.ancestors(), ...chainUnderPoint(root, centreX, centreY)];
    const target = bestFitTarget(candidates, t, area);
    if (!target) {
      return;
    }
    if (target.id === focusNode.id) {
      applyTransform(transformFor(target, area), false);
      return;
    }
    open(target);
  }, [applyTransform, focusNode, freeArea, open, root]);

  const snapRef = useRef(snap);
  useEffect(() => {
    snapRef.current = snap;
  }, [snap]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !root) {
      return;
    }
    const behaviour = zoom<HTMLDivElement, unknown>()
      .clickDistance(CLICK_DISTANCE_PX)
      .filter((event: Event) => {
        const target = event.target as Element | null;
        if (target?.closest('[data-ui]')) {
          return false;
        }
        const mouse = event as MouseEvent;
        if (mouse.button !== undefined && mouse.button !== 0) {
          return false;
        }
        return !(mouse.ctrlKey && event.type !== 'wheel');
      })
      .on('zoom', (event: { transform: ZoomTransform; sourceEvent: Event | null }) => {
        transformRef.current = event.transform;
        if (event.sourceEvent) {
          movedRef.current = true;
        }
        setTick((value) => value + 1);
      })
      .on('end', (event: { sourceEvent: Event | null }) => {
        if (!event.sourceEvent || !movedRef.current) {
          return;
        }
        movedRef.current = false;
        snapRef.current();
      });

    zoomRef.current = behaviour;
    const selection = select<HTMLDivElement, unknown>(stage);
    selection.call(behaviour).on('dblclick.zoom', null);
    behaviour.scaleExtent(scaleExtent(root, freeArea()));
    applyTransform(transformFor(root, freeArea()), true);

    return () => {
      selection.on('.zoom', null);
      zoomRef.current = null;
    };
  }, [applyTransform, freeArea, root]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) {
      return;
    }
    let frame = 0;
    const relayout = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const width = window.innerWidth;
        const height = window.innerHeight;
        setStack(
          width - STACK_BREAKPOINT_PX <
            Math.max(STACK_MIN_PX, STACK_HEIGHT_SHARE * (height - STACK_HEIGHT_ALLOWANCE_PX)),
        );
        if (animatingRef.current) {
          pendingRelayoutRef.current = true;
          return;
        }
        if (root && focusNode && zoomRef.current) {
          zoomRef.current.scaleExtent(scaleExtent(root, freeArea()));
          applyTransform(transformFor(focusNode, freeArea()), true);
        }
      });
    };
    const observer = new ResizeObserver(relayout);
    observer.observe(stage);
    if (crumbRef.current) {
      observer.observe(crumbRef.current);
    }
    if (captionRef.current) {
      observer.observe(captionRef.current);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [applyTransform, focusNode, freeArea, root]);

  useEffect(() => {
    if (!root || !focusNode) {
      return;
    }
    const rootName = nameOf(labelOf(root), idOf(root));
    document.title =
      focusNode === root ? rootName : `${nameOf(labelOf(focusNode), idOf(focusNode))} · ${rootName}`;
  }, [focusNode, root]);

  const place = useCallback((nodes: readonly Node[]): Placed[] => {
    const t = transformRef.current;
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    return nodes
      .map((node) => ({ node, p: project(node, t) }))
      .filter((entry) => isWorthDrawing(entry.p, viewport))
      .map((entry) => ({
        id: idOf(entry.node),
        label: labelOf(entry.node),
        childCount: entry.node.children?.length ?? 0,
        x: entry.p.x,
        y: entry.p.y,
        r: entry.p.r,
      }));
  }, []);

  const isLeafOpen = Boolean(focusNode && !closed && (focusNode.children?.length ?? 0) === 0);

  const kids = useMemo<Placed[]>(() => {
    if (!root || !focusNode) {
      return [];
    }
    if (closed) {
      return place([root]);
    }
    if (isLeafOpen) {
      return [];
    }
    return place(clockwise(focusNode.children ?? [], focusNode));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, focusNode, closed, isLeafOpen, place, tick]);

  const decor = useMemo<Placed[]>(() => {
    if (!focusNode) {
      return [];
    }
    return isLeafOpen ? place([focusNode]) : kids;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNode, isLeafOpen, kids, place, tick]);

  const activate = useCallback(
    (id: string) => {
      if (!root) {
        return;
      }
      const node = root.find((candidate) => candidate.id === id);
      if (node) {
        open(node);
      }
    },
    [open, root],
  );

  if (failure) {
    return <ErrorScreen failure={failure} dataUrl={dataUrl} />;
  }

  if (!root || !focusNode) {
    return (
      <main className="fixed inset-0 grid place-items-center bg-[Canvas] font-sans text-[CanvasText]">
        <h1 id={titleId} tabIndex={-1}>
          Loading…
        </h1>
      </main>
    );
  }

  const trail = focusNode
    .ancestors()
    .reverse()
    .map((node) => ({ id: idOf(node), label: labelOf(node) }));
  const childCount = focusNode.children?.length ?? 0;

  return (
    <>
      <div
        ref={stageRef}
        onClick={up}
        className="fixed inset-0 touch-none overflow-hidden bg-[Canvas] font-sans"
      >
        {decor.map((item) => (
          <div
            key={item.id}
            aria-hidden="true"
            className={[SPHERE_CLASSES, ...(isLeafOpen ? [OPEN_LEAF_CLASSES] : [])].join(' ')}
            style={{
              left: `${item.x - item.r}px`,
              top: `${item.y - item.r}px`,
              width: `${item.r * 2}px`,
              height: `${item.r * 2}px`,
              boxShadow: `0 ${clamp(1, item.r * 0.04, 10)}px ${clamp(2, item.r * 0.1, 24)}px rgba(0,0,0,0.28)`,
            }}
          >
            {isLeafOpen && (
              <span
                className="text-center text-[CanvasText]"
                style={{
                  fontSize: `${clamp(LEAF_LABEL_MIN_PX, item.r * LEAF_LABEL_SCALE, LEAF_LABEL_MAX_PX)}px`,
                  maxWidth: `${item.r * LEAF_LABEL_WIDTH_SCALE}px`,
                }}
              >
                {item.label}
              </span>
            )}
          </div>
        ))}
      </div>

      <Breadcrumb
        ref={crumbRef}
        trail={trail}
        currentId={idOf(focusNode)}
        onJump={(id) => activate(id)}
      />

      <main aria-labelledby={titleId} className="font-sans">
        <ChildButtons
          ownerName={
            closed ? nameOf(labelOf(root), idOf(root)) : nameOf(labelOf(focusNode), idOf(focusNode))
          }
          kids={kids}
          onActivate={activate}
        />
        <CaptionPanel
          ref={captionRef}
          stack={stack}
          showHints={!stack && window.innerHeight >= HINTS_MIN_HEIGHT_PX}
          closed={closed}
          depth={focusNode.depth}
          childCount={childCount === 0 ? null : childCount}
          label={labelOf(focusNode)}
          focusId={idOf(focusNode)}
          description={focusNode.data?.description ?? null}
          rootName={nameOf(labelOf(root), idOf(root))}
          parentName={
            focusNode.parent
              ? nameOf(labelOf(focusNode.parent), idOf(focusNode.parent))
              : null
          }
          titleRef={titleRef}
          onHome={home}
          onBack={up}
          reduceMotion={reduceMotion}
          onToggleMotion={toggleReduceMotion}
        />
      </main>

      <LiveRegion text={fallbackText} />
    </>
  );
};

const ErrorScreen = ({ failure, dataUrl }: { failure: LoadFailure; dataUrl: string }) => {
  const title = failure.kind === 'empty' ? 'No data' : 'Tree unavailable';
  const message =
    failure.kind === 'empty'
      ? `No data yet. Add rows to ${dataUrl} with the columns path, label, description. The root row uses the path "/".`
      : failure.kind === 'stratify'
        ? `${dataUrl} could not be read as a tree: ${failure.detail}`
        : `The tree could not be loaded from ${dataUrl}. Check your connection and reload the page.`;
  return (
    <main className="fixed inset-0 grid place-items-center bg-[Canvas] p-4 font-sans text-[CanvasText]">
      <div>
        <h1 id={titleId} tabIndex={-1}>
          {title}
        </h1>
        <p id={errorMessageId} {...{ [failureKindAttribute]: failure.kind }} role="alert">
          {message}
        </p>
      </div>
    </main>
  );
};
