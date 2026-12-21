import {IncomingMessage,ServerResponse} from 'node:http'
export declare function proxy(req:IncomingMessage,res:ServerResponse):Promise<void>
