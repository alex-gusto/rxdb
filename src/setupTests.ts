// jest setup
import { TextEncoder, TextDecoder } from 'util';
import * as nodeCrypto from 'node:crypto';

declare global {
    // eslint-disable-next-line no-var
    var TextEncoder: typeof TextEncoder | undefined;
    // eslint-disable-next-line no-var
    var TextDecoder: typeof TextDecoder | undefined;
    // eslint-disable-next-line no-var
    var crypto: Crypto | undefined;
}

// Polyfill TextEncoder/TextDecoder (Node < 19 or some Jest envs)
if (!(global as any).TextEncoder) (global as any).TextEncoder = TextEncoder as any;
if (!(global as any).TextDecoder) (global as any).TextDecoder = TextDecoder as any;

// Polyfill Web Crypto for RxDB (Node < 18)
if (!(global as any).crypto) {
    (global as any).crypto = (nodeCrypto as any).webcrypto as Crypto;
}


