import {
    Object,
    String,
    Array,
    Literal,
    Boolean,
    Number,
    type TProperties,
    type ObjectOptions,
    TObject,
    Static,
    TSchema,
    Union,
    Optional,
    Ref,
} from '@sinclair/typebox/type';
import { RxJsonSchema } from 'rxdb';

const Shema = <T extends TProperties>(properties: T) => {
    return Object<T>(properties, { version: 0, primaryKey: 'id' });
};

export const toRxSchema = <T extends TSchema>(schema: T) =>
    schema as unknown as RxJsonSchema<Static<typeof schema>>;

export const nodeSchema = Shema({
    id: String({ maxLength: 100 }),
    name: String(),
    root: Optional(Boolean()),
    type: Union([Literal('folder'), Literal('var')]),
    childrenIds: Array(String(), { uniqueItems: true }),
});

export type Node = Static<typeof nodeSchema>;

export const folderSchema = Shema({
    id: String({ maxLength: 100 }),
    data: Object({
        comments: String(),
    }),
});

export type Folder = Static<typeof folderSchema>;

export const varsSchema = Shema({
    id: String({ maxLength: 100 }),
    data: Object({
        comments: String(),
    }),
});

export type Vars = Static<typeof varsSchema>;
