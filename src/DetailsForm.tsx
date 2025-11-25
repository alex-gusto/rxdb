import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Form, Input, Space, Typography } from 'antd';
import { useTree } from './TreeService';
import type { Models } from './types';

interface DetailsFormProps {
    selectedId?: string | null;
}

export const DetailsForm: React.FC<DetailsFormProps> = ({ selectedId }) => {
    const treeService = useTree();
    const [loading, setLoading] = useState(false);
    const [model, setModel] = useState<Models | null>(null);

    const [form] = Form.useForm<{ name: string; comments: string }>();

    const load = useMemo(
        () => async (id?: string | null) => {
            if (!id) {
                setModel(null);
                form.resetFields();
                return;
            }
            setLoading(true);
            const m = await treeService.getNode(id);
            setModel(m as Models | null);
            if (m) {
                form.setFieldsValue({
                    name: m.name,
                    comments: (m.data as any)?.comments ?? '',
                });
            } else {
                form.resetFields();
            }
            setLoading(false);
        },
        [form, treeService]
    );

    useEffect(() => {
        void load(selectedId);
        // return treeService.onTreeChanged(() => void load(selectedId));
    }, [selectedId, treeService, load]);

    const onSubmit = async (values: { name: string; comments: string }) => {
        if (!model) return;
        setLoading(true);
        await treeService.updateNode({
            ...model,
            name: values.name,
            data: { comments: values.comments },
        } as Models);
        setLoading(false);
    };

    const debounceRef = useRef<number | null>(null);
    const scheduleSave = (values: { name: string; comments: string }) => {
        if (debounceRef.current) window.clearTimeout(debounceRef.current);
        debounceRef.current = window.setTimeout(() => {
            void onSubmit(values);
        }, 400);
    };

    const onValuesChange = (_: any, values: { name: string; comments: string }) => {
        // live update on change with debounce
        scheduleSave(values);
    };

    if (!selectedId) {
        return (
            <div style={{ padding: 16 }}>
                <Typography.Text type="secondary">
                    Select a node to edit details
                </Typography.Text>
            </div>
        );
    }

    return (
        <div style={{ padding: 16 }}>
            <Form form={form} layout="vertical" onFinish={onSubmit} onValuesChange={onValuesChange} disabled={loading || !model}>
                <Form.Item label="Name" name="name" rules={[{ required: true, message: 'Please enter a name' }]}>
                    <Input placeholder="Name" />
                </Form.Item>
                <Form.Item label="Comments" name="comments">
                    <Input.TextArea rows={6} placeholder="Comments" />
                </Form.Item>
            </Form>
        </div>
    );
};


