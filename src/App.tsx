import React from "react";
import "./App.css";
import { Splitter } from "antd";
import { VirtualTree } from "./finder";
import { DetailsForm } from "./DetailsForm";
import { useState } from "react";

const App = () => {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    return (
        <Splitter
            style={{
                height: "100vh",
                boxShadow: "0 0 10px rgba(0, 0, 0, 0.1)",
            }}
        >
            <Splitter.Panel defaultSize="40%" min="20%" max="70%">
                <VirtualTree
                    selectedId={selectedId}
                    onSelectNode={setSelectedId}
                />
            </Splitter.Panel>
            <Splitter.Panel>
                <DetailsForm selectedId={selectedId} />
            </Splitter.Panel>
        </Splitter>
    );
};

export default App;
