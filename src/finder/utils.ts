import { Models } from '../types';

export type TreeNode = {
    key: string;
    id: string;
    depth: number;
    name: string;
    isLeaf?: boolean;
    expanded?: boolean;
    parent?: TreeNode;
};

export const toNode = (model: Models, parent?: TreeNode) =>
    ({
        key: model.id,
        id: model.id,
        name: model.name,
        isLeaf: model.childrenIds.length === 0,
        parent,
        get depth() {
            if (!model.root && !this.parent) {
                throw new Error('No parent');
            }

            return model.root ? 0 : this.parent!.depth + 1;
        },
    } satisfies TreeNode);
