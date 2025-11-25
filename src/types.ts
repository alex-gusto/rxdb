export interface Model {
    id: string;
    name: string;
    childrenIds: string[];
    type: 'folder' | 'var';
    root?: boolean;
    data: unknown;
}

export interface Folder extends Model {
    type: 'folder';
    data: {
        comments: string;
    };
}

export interface Var extends Model {
    type: 'var';
    data: {
        comments: string;
    };
}

export type Models = Folder | Var;
