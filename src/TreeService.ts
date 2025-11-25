import { combineLatest, switchMap, of, map, Observer } from 'rxjs';
import { DB, getDB, TreeResource } from './Database';
import { Node } from './Schema';
import type { Models } from './types';
import React, { createContext, useContext } from 'react';

export class TreeService implements TreeResource {
    constructor(private db: DB) {}

    #getCollection(type: Node['type']) {
        return this.db[`${type}s`];
    }

    destroy() {
        return this.db.close();
    }

    async addNode(model: Models) {
        const { data, ...node } = model;

        if (node.type === 'var') {
            await this.db.vars.insert({
                id: node.id,
                data,
            });
        }

        if (node.type === 'folder') {
            await this.db.folders.insert({
                id: node.id,
                data,
            });
        }

        const doc = await this.db.tree.insert(node);

        return doc;
    }

    async updateNode(model: Models): Promise<Models> {
        const { id, name, data, type } = model;
        const node = await this.findNode(id);
        if (node) {
            await node.update({
                $set: { name },
            } as any);
        }

        const collection = this.#getCollection(type);
        const dataDoc = await collection.findOne({ selector: { id } }).exec();

        if (dataDoc) {
            await dataDoc.patch({ data });
        }

        return model;
    }

    async findNode(id: string) {
        const map = await this.db.tree.findByIds([id]).exec();
        return map.get(id);
    }

    async findNodes(ids: string[]) {
        const map = await this.db.tree.findByIds(ids).exec();
        return ids.map((id) => map.get(id));
    }

    async getNode(id: string) {
        const node = await this.findNode(id);

        if (!node) {
            return null;
        }

        const data = await this.#getCollection(node.type)
            .findOne({
                selector: { id },
            })
            .exec();

        if (!data) {
            return null;
        }

        return {
            ...node.toMutableJSON(),
            data: data.toMutableJSON().data,
        } satisfies Models;
    }

    async addChildren(id: string, children: Models[]) {
        const parent = await this.findNode(id);

        if (!parent) {
            return null;
        }

        await parent.update({
            $push: {
                childrenIds: { $each: children.map((c) => c.id) },
            },
        });

        return Promise.all(children.map((c) => this.addNode(c)));
    }

    async removeChildren(id: string, childrenIds: string[]) {
        const parent = await this.findNode(id);

        if (!parent) {
            return null;
        }

        // TODO: cleanup related collections in background
        await parent.update({
            $pull: {
                childrenIds: { $in: childrenIds },
            },
        } as any);

        await this.db.tree.bulkRemove(childrenIds);
    }

    async getChildren(id: string) {
        const parent = await this.findNode(id);

        if (!parent) {
            return [];
        }

        return Promise.all(parent.childrenIds.map((id) => this.getNode(id)));
    }

    async getRoot() {
        const node = await this.db.tree
            .findOne({ selector: { root: true } })
            .exec();

        if (!node) return null;

        return this.getNode(node.id);
    }

    async getTree(id?: string) {
        const build = async (nodeId: string): Promise<any> => {
            const node = await this.getNode(nodeId);
            if (!node) return null;

            const children = await Promise.all(
                node.childrenIds.map((childId: string) => build(childId))
            );

            return {
                ...node,
                children: children.filter(Boolean),
            };
        };

        if (!id) {
            const root = await this.db.tree
                .findOne({ selector: { root: true } })
                .exec();
            if (!root) return null;
            id = root.id;
        }

        return build(id);
    }

    onTreeChanged(cb: (e: any) => void) {
        return this.db.tree.$.subscribe(cb);
    }

    async onNodeChanged(id: string, cb: (m: Models) => void) {
        const node = await this.findNode(id);

        if (!node) return;

        return node.$.pipe(
            switchMap((doc) => {
                if (!doc) return of(null);
                const data = this.#getCollection(node.type).findOne({
                    selector: { id },
                }).$;

                return combineLatest([of(doc), data]);
            }),
            // @ts-expect-error
            map(([node, dataDoc]) =>
                node ? { ...node, data: dataDoc?.toMutableJSON()?.data } : null
            )
        ).subscribe((m) => cb(m));
    }
}

const TreeCtx = createContext<TreeService | null>(null);

export const useTree = () => {
    return useContext(TreeCtx)!;
};

export const TreeProvider = ({
    children,
    tree,
}: {
    children: React.ReactNode;
    tree: TreeService;
}) => {
    return React.createElement(TreeCtx.Provider, { value: tree }, children);
};
