
declare module 'discord-rpc' {
  export class Client {
    constructor(options: { transport: 'ipc' | 'websocket' });
    login(options: { clientId: string; clientSecret?: string; accessToken?: string; rpcToken?: string; tokenEndpoint?: string }): Promise<this>;
    setActivity(args: any, pid?: number): Promise<void>;
    clearActivity(pid?: number): Promise<void>;
    destroy(): Promise<void>;
    on(event: 'ready' | 'connected' | 'disconnected', listener: () => void): this;
  }
  export function register(id: string): boolean;
}
