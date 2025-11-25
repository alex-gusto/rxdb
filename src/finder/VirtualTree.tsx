import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import { Dropdown, Button, Space } from "antd";
import { useTree } from "../TreeService";
import { Models } from "../types";
import { uuid } from "../utils";
import { toNode as toBaseNode, TreeNode } from "./utils";
import { useVirtualizer } from "@tanstack/react-virtual";

export interface VirtualTreeProps {
    height?: number;
    rowHeight?: number;
    onSelectNode?: (id: string | null) => void;
    selectedId?: string | null;
}

const ListItem = memo(
    ({
        row,
        isExpanded,
        collapse,
        expand,
        selectedId,
        onAddChild,
        onSelectNode,
    }: {
        row: TreeNode;
        selectedId?: string | null;
        isExpanded: boolean;
        collapse: (id: string) => void;
        expand: (id: string) => void;
        onAddChild: (type: Models["type"], id: string) => void;
        onSelectNode?: (id: string | null) => void;
    }) => {
        const items = [
            { key: "folder", label: "Add folder" },
            { key: "var", label: "Add var" },
        ];

        return (
            <Space.Compact block>
                <div
                    style={{
                        width: row.depth * 16 + "px",
                    }}
                ></div>
                <Button
                    type="text"
                    size="small"
                    style={{
                        cursor: row.isLeaf ? "default" : "pointer",
                        width: 30,
                        display: "inline-flex",
                        justifyContent: "center",
                    }}
                    onClick={() =>
                        isExpanded ? collapse(row.id) : expand(row.id)
                    }
                    aria-label={row.expanded ? "Collapse" : "Expand"}
                >
                    {row.isLeaf ? "" : isExpanded ? "▾" : "▸"}
                </Button>
                <Dropdown
                    trigger={["contextMenu"]}
                    menu={{
                        items,
                        onClick: ({ key }) =>
                            onAddChild(key as Models["type"], row.id),
                    }}
                >
                    <span
                        style={{
                            cursor: "pointer",
                            userSelect: "none",
                            width: "100%",
                            backgroundColor:
                                selectedId === row.id ? "tomato" : "",
                        }}
                        onClick={() => onSelectNode?.(row.id)}
                        title={row.name}
                    >
                        {row.name}
                    </span>
                </Dropdown>
            </Space.Compact>
        );
    }
);

export const VirtualTree: React.FC<VirtualTreeProps> = ({
    height = 600,
    rowHeight = 24,
    onSelectNode,
    selectedId,
}) => {
    const treeService = useTree();
    const [rows, setRows] = useState<TreeNode[]>([]);
    const indexesRef = useRef<Map<string, number>>(new Map());
    const parentsRef = useRef<Map<string, TreeNode>>(new Map());
    const [expanded, setExpanded] = useState(() => new Set<string>());

    const parentRef = useRef<HTMLDivElement>(null);
    const virtual = useVirtualizer({
        count: rows.length,
        getScrollElement: () => parentRef.current,
        estimateSize: () => 36,
    });

    const toNode = (model: Models, parent?: TreeNode) =>
        toBaseNode(model, parent ?? parentsRef.current.get(model.id));

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const root = await treeService.getRoot();
            if (!root || cancelled) return;

            setRows([toNode(root)]);
        })();

        return () => {
            cancelled = true;
        };
    }, [treeService]);

    useEffect(() => {
        const m = new Map<string, number>();
        rows.forEach((r, i) => m.set(r.id, i));
        console.log("🚀 ~ VirtualTree ~ rows:", rows.length);
        indexesRef.current = m;
    }, [rows]);

    // Subscribe to entire tree collection changes and refresh visible rows
    useEffect(() => {
        const sub = treeService.onTreeChanged(async (e) => {
            const { operation, documentData } = e;
            const { id } = documentData;

            if (operation === "INSERT") {
                setRows((prev) => {
                    return [...prev, toNode(documentData)];
                });
            }

            if (operation === "UPDATE") {
                const idx = indexesRef.current.get(id);
                if (idx === undefined) return;

                setRows((prev) => {
                    const next = prev.slice(); // shallow copy once
                    next[idx] = toNode(documentData); // replace only one item

                    documentData.childrenIds.map((id: string) => {
                        parentsRef.current.set(id, next[idx]);
                    });

                    return next;
                });
            }
        });

        return () => sub.unsubscribe();
    }, [treeService]);

    const addChild = useCallback(
        async (type: Models["type"], parentId: string) => {
            const name = window.prompt(`New ${type} name`, "new-node");
            if (!name) return;
            const child: Models = {
                id: uuid(),
                name,
                type,
                childrenIds: [],
                data: { comments: "" },
            };

            await treeService.addChildren(parentId, [child]);

            setExpanded((prev) => new Set(prev).add(parentId));
        },
        [treeService, setExpanded]
    );

    const loadChildren = useCallback(
        async (parentId: string) => {
            const idx = indexesRef.current.get(parentId);
            if (idx === undefined) return;

            const parent = rows[idx];

            const children = (await treeService.getChildren(parentId))
                .filter((row): row is Models => !!row)
                .map((row) => toNode(row, parent));

            setRows((prev) => {
                const next = prev.slice();
                next.splice(idx + 1, 0, ...children);
                return next;
            });
        },
        [toNode]
    );

    const expand = useCallback(
        async (parentId: string) => {
            await loadChildren(parentId);

            setExpanded((prev) => new Set(prev).add(parentId));
        },
        [loadChildren, setExpanded]
    );

    const collapse = (parentId: string) => {
        const idx = indexesRef.current.get(parentId);
        if (idx === undefined) return;

        const remove: string[] = [];
        const startDepth = rows[idx].depth;
        for (
            let i = idx + 1;
            i < rows.length && rows[i].depth > startDepth;
            i++
        ) {
            remove.push(rows[i].id);
        }

        setExpanded((prev) => {
            const next = new Set(prev);
            next.delete(parentId);

            remove.forEach((id) => {
                next.delete(id);
            });

            return next;
        });

        setRows((prev) => {
            const next = prev.slice();
            next.splice(idx + 1, remove.length);
            return next;
        });
    };

    return (
        <>
            <div style={{ marginBottom: 8 }}>
                <Dropdown
                    menu={{
                        items: [
                            { key: "add_root", label: "Add root" },
                            { key: "expand", label: "Expand" },
                        ],
                        onClick: async ({ key }) => {
                            if (key === "add_root") {
                                treeService.addNode({
                                    id: uuid(),
                                    name: "Root",
                                    root: true,
                                    type: "folder",
                                    data: {
                                        comments: "",
                                    },
                                    childrenIds: [],
                                });
                            }

                            if(key === "expand") {
                                
                            }
                        },
                    }}
                >
                    <Button>Actions</Button>
                </Dropdown>
            </div>
            <div ref={parentRef} style={{ height: 500, overflow: "auto" }}>
                <div
                    style={{
                        height: virtual.getTotalSize(),
                        position: "relative",
                    }}
                >
                    {virtual.getVirtualItems().map((v) => (
                        <div
                            key={v.key}
                            style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: "100%",
                                height: v.size,
                                transition: "0.2s ease-in",
                                transform: `translateY(${v.start}px)`,
                            }}
                        >
                            <ListItem
                                selectedId={selectedId}
                                row={rows[v.index]}
                                isExpanded={expanded.has(rows[v.index].id)}
                                expand={expand}
                                collapse={collapse}
                                onAddChild={addChild}
                                onSelectNode={onSelectNode}
                            />
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
};
