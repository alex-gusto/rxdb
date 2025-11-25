import { TreeService } from './TreeService';
import { TreeResource, getDB } from './Database';
import { Folder, Var } from './types';

let db: TreeService;

beforeAll(async () => {
    db = await getDB().then((db) => new TreeService(db));
});

afterAll(() => {
    return db.destroy();
});

const ROOT_ID = 'root';
const FOLDER_ID = 'folder-1';
const VAR_ID = 'var-1';

const model = {
    id: ROOT_ID,
    name: 'root',
    type: 'folder',
    root: true,
    data: {
        comments: 'Foo',
    },
    childrenIds: [],
} satisfies Folder;

const model1 = {
    id: FOLDER_ID,
    name: 'Folder',
    type: 'folder',
    data: {
        comments: 'Foo',
    },
    childrenIds: [],
} satisfies Folder;

const model2 = {
    id: VAR_ID,
    name: 'Var',
    type: 'var',
    data: {
        comments: 'Foo',
    },
    childrenIds: [],
} satisfies Var;

it('should add node', async () => {
    await db.addNode(model);

    const node = await db.getNode(ROOT_ID);

    expect(node).toMatchObject(model);
});

it('should add children', async () => {
    await db.addChildren(ROOT_ID, [model1, model2]);

    const root = await db.getNode(ROOT_ID);
    const child1 = await db.getNode(model1.id);
    const child2 = await db.getNode(model2.id);

    expect(root!.childrenIds).toMatchObject([model1.id, model2.id]);
    expect(child1).toMatchObject(model1);
    expect(child2).toMatchObject(model2);
});

it('should get children', async () => {
    const children = await db.getChildren(ROOT_ID);

    expect(children).toMatchObject([model1, model2]);
});

it('should remove children', async () => {
    await db.removeChildren(ROOT_ID, [FOLDER_ID]);

    const root = await db.getNode(ROOT_ID);
    const child1 = await db.getNode(FOLDER_ID);

    expect(root!.childrenIds).toMatchObject([VAR_ID]);
    expect(child1).toBeFalsy();
});
