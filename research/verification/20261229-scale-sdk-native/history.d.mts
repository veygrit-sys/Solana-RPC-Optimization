import type {Rpc,GetSignatureStatusesApi,Signature} from '@solana/kit';
export type HistoryOptions=Readonly<{mode?:'stock'|'auto';knownUnique?:boolean;frozenView?:Readonly<{immutable:true;slot:bigint}>;parallel?:number;windowSize?:number;abortSignal?:AbortSignal}>;
export type HistoryStatus=Awaited<ReturnType<Rpc<GetSignatureStatusesApi>['getSignatureStatuses']>['send'] extends (...args: never[])=>infer R?R:never>['value'][number];
export function lookupSignatureStatuses(rpc:Rpc<GetSignatureStatusesApi>,keys:readonly Signature[],opts?:HistoryOptions):Promise<readonly HistoryStatus[]>;
