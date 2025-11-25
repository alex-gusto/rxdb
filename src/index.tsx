import "babel-polyfill";
import { createRoot } from "react-dom/client";
import { TreeProvider, TreeService } from "./TreeService";
import { getDB } from "./Database";
import { Suspense, lazy } from "react";

const App = lazy(() =>
    getDB().then((db) => {
        return import("./App").then((module) => {
            return {
                default: (props: any) => (
                    <TreeProvider tree={new TreeService(db)}>
                        <module.default {...props} />
                    </TreeProvider>
                ),
            };
        });
    })
);

const root = document.getElementById("app");
if (root) {
    createRoot(root).render(
        <Suspense fallback={<div>Loading database...</div>}>
            <App />
        </Suspense>
    );
}
