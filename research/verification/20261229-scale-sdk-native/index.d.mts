import type {Address, Rpc, GetMultipleAccountsApi} from '@solana/kit';
export type ReadOptions = Readonly<{
 mode?: 'stock'|'auto'; parallel?: number; windowSize?: number; knownUnique?: boolean;
 frozenView?: Readonly<{immutable:true;slot:bigint}>;
 abortSignal?: AbortSignal;
 config?: Readonly<{encoding?:'base64';commitment?:'processed'|'confirmed'|'finalized';minContextSlot?:bigint;dataSlice?:Readonly<{offset:number;length:number}>}>;
}>;
export type AccountValue = Readonly<{data:readonly [string,'base64']; executable:boolean; lamports:bigint; owner:Address; rentEpoch?:bigint; space:bigint}>|null;
export function lookupAccounts(rpc:Rpc<GetMultipleAccountsApi>,keys:readonly Address[],opts?:ReadOptions):Promise<readonly AccountValue[]>;
export function streamAccounts(rpc:Rpc<GetMultipleAccountsApi>,keys:readonly Address[],opts?:ReadOptions):AsyncGenerator<Readonly<{offset:number;values:readonly AccountValue[]}>,void,unknown>;
