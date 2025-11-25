import { DB } from './Database';
import { TreeService } from './TreeService';

export const uuid = () => Math.random().toString(36).slice(2);

const createNode = (name: string, type: 'folder' | 'var') => ({
    id: uuid(),
    name,
    type,
    data: {
        comments: 'Foo',
    },
    childrenIds: [],
});

const range = (min: number, max: number) =>
    Math.floor(Math.random() * max) + min;

export const mockDB = async (db: DB, deep = 3, maxKids = 4) => {
    const tree = new TreeService(db);

    async function generate(parentId: string, deep: number) {
        const children = await tree.addChildren(
            parentId,
            [...Array(range(1, maxKids))].map((_, i) =>
                createNode('Child' + i, deep === 1 ? 'var' : 'folder')
            )
        );

        if (deep > 0 && children) {
            for (const child of children) {
                await generate(child.id, deep - 1);
            }
        }
    }

    const root = await tree.addNode({
        ...createNode('Root', 'folder'),
        root: true,
    });

    await generate(root.id, deep - 1);
};
