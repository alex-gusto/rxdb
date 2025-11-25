import {
    createRxDatabase,
    addRxPlugin,
    RxDatabase,
    RxCollection,
    RxDocument,
} from "rxdb";
import {
    folderSchema,
    nodeSchema,
    toRxSchema,
    varsSchema,
    Node,
    Folder,
    Vars,
} from "./Schema";
import { wrappedValidateAjvStorage } from "rxdb/plugins/validate-ajv";
import { replicateRxCollection } from "rxdb/plugins/replication";
import { RxDBUpdatePlugin } from "rxdb/plugins/update";
import { getRxStorageDexie } from "rxdb/plugins/storage-dexie";

const syncURL = "http://" + window.location.hostname + ":10102/";
console.log("host: " + syncURL);
import { RxDBDevModePlugin } from "rxdb/plugins/dev-mode";
import { Models } from "./types";
import { mockDB } from "./utils";

export type DB = RxDatabase<{
    tree: RxCollection<Node>;
    folders: RxCollection<Folder>;
    vars: RxCollection<Vars>;
}>;

const _create = async () => {
    addRxPlugin(RxDBDevModePlugin);
    addRxPlugin(RxDBUpdatePlugin);

    console.log("DatabaseService: creating database..");
    const db = await createRxDatabase<DB>({
        name: "app",
        closeDuplicates: true,
        storage: wrappedValidateAjvStorage({
            storage: getRxStorageDexie(),
        }),
    });
    console.log("DatabaseService: created database");
    // @ts-expect-error
    window["db"] = db; // write to window for debugging

    // create collections
    console.log("DatabaseService: create collections");
    await db.addCollections({
        tree: {
            schema: toRxSchema(nodeSchema),
        },
        folders: {
            schema: toRxSchema(folderSchema),
        },
        vars: {
            schema: toRxSchema(varsSchema),
        },
    });

    console.log("DatabaseService: mocking");
    await mockDB(db, 2, 20);

    const query = db.tree.count();

    // get the count result once
    const matchingAmount = await query.exec(); // > number

    // hooks
    console.log("DatabaseService: add hooks", matchingAmount);
    // db.collections.heroes.preInsert(docObj => {
    //     const { color } = docObj;
    //     return db.collections.heroes.findOne({
    //         selector: { color }
    //     }).exec().then(has => {
    //         if (has !== null) {
    //             console.error('another hero already has the color ' + color);
    //             throw new Error('color already there');
    //         }
    //         return db;
    //     });
    // });

    console.log("DatabaseService: sync - start live");
    // assume your server exposes:
    //   GET  /changes?since=<cp>&limit=<n>  -> { docs: [...], checkpoint: <cp> }
    //   POST /bulk                         -> accept array of docs to write

    const replicationState = replicateRxCollection({
        collection: db.tree,
        replicationIdentifier: "tree-replication",
        live: true,

        pull: {
            async handler(latestCheckpoint, batchSize) {
                console.log(
                    "🚀 ~ handler ~ batchSize:",
                    latestCheckpoint,
                    batchSize
                );

                // const since = latestCheckpoint ? encodeURIComponent(JSON.stringify(latestCheckpoint)) : '';
                // const url = `${base}changes?since=${since}&limit=${batchSize}`;
                // const res = await fetch(url);
                // if (!res.ok) throw new Error(`pull failed: ${res.status} ${res.statusText}`);
                // const { docs, checkpoint } = await res.json();

                // MUST return this exact shape:
                return {
                    documents: [], // array of docs to apply locally
                    checkpoint: 0, // opaque value the server gives you
                };
            },
        },

        push: {
            async handler(rows) {
                console.log("🚀 ~ push nodes", rows);
                // // rows is an array like: [{ assumedMasterState, newDocumentState }, ...]
                // // You typically send newDocumentState to the server.
                // const docsToPush = rows.map(r => r.newDocumentState);

                // const res = await fetch(`${base}bulk`, {
                //     method: 'POST',
                //     headers: { 'Content-Type': 'application/json' },
                //     body: JSON.stringify(docsToPush)
                // });
                // if (!res.ok) throw new Error(`push failed: ${res.status} ${res.statusText}`);

                // If the server returns conflict info, map it here; otherwise:
                return [];
            },
        },
    });

    replicationState.error$.subscribe((err) => {
        console.log("Got replication error:");
        console.dir(err);
    });

    replicateRxCollection({
        collection: db.folders,
        replicationIdentifier: "folders-replication",
        live: true,

        pull: {
            async handler(latestCheckpoint, batchSize) {
                // const since = latestCheckpoint ? encodeURIComponent(JSON.stringify(latestCheckpoint)) : '';
                // const url = `${base}changes?since=${since}&limit=${batchSize}`;
                // const res = await fetch(url);
                // if (!res.ok) throw new Error(`pull failed: ${res.status} ${res.statusText}`);
                // const { docs, checkpoint } = await res.json();

                // MUST return this exact shape:
                return {
                    documents: [], // array of docs to apply locally
                    checkpoint: 0, // opaque value the server gives you
                };
            },
        },

        push: {
            async handler(rows) {
                console.log("🚀 ~ push folders:", rows);
                // // rows is an array like: [{ assumedMasterState, newDocumentState }, ...]
                // // You typically send newDocumentState to the server.
                // const docsToPush = rows.map(r => r.newDocumentState);

                // const res = await fetch(`${base}bulk`, {
                //     method: 'POST',
                //     headers: { 'Content-Type': 'application/json' },
                //     body: JSON.stringify(docsToPush)
                // });
                // if (!res.ok) throw new Error(`push failed: ${res.status} ${res.statusText}`);

                // If the server returns conflict info, map it here; otherwise:
                return [];
            },
        },
    });

    return db;
};

export interface TreeResource {
    addNode: (node: Models) => Promise<RxDocument<Node, {}>>;
    updateNode: (node: Models) => Promise<Models>;
    getNode: (id: string) => Promise<Models | null>;
    findNode: (id: string) => Promise<RxDocument<Node, {}> | undefined>;
    findNodes: (ids: string[]) => Promise<(RxDocument<Node, {}> | undefined)[]>;
    addChildren: (
        id: string,
        children: Models[]
    ) => Promise<RxDocument<Node, {}>[] | null>;
    removeChildren: (id: string, children: string[]) => Promise<void | null>;
    getChildren: (id: string) => Promise<(Models | null)[]>;
    getTree: (id?: string) => Promise<Models & { children: Models[] }>;
    destroy: () => Promise<boolean>;
}

let dbPromise: Promise<DB> | null = null;

export const getDB = () => {
    if (!dbPromise) dbPromise = _create();

    return dbPromise;
};
