console.log('jest setup');
import { TextEncoder, TextDecoder } from 'util';
import * as nodeCrypto from 'node:crypto';

// Polyfill TextEncoder/TextDecoder (Node < 19 or some Jest envs)
if (!global.TextEncoder) global.TextEncoder = TextEncoder;
if (!global.TextDecoder) global.TextDecoder = TextDecoder;

// Polyfill Web Crypto for RxDB (Node < 18)
if (!global.crypto) {
    global.crypto = nodeCrypto.webcrypto;
}
