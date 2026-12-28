import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
const A='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function key(i){
 const b=createHash('sha256').update('synthetic account fixture '+i).digest();
 let n=BigInt('0x'+b.toString('hex')),s='';
 while(n){s=A[Number(n%58n)]+s;n/=58n}
 let z=0;while(b[z]===0)z++;return '1'.repeat(z)+s;
}
export const N=2048;
export function account(i){
 if(i%7===0)return null;
 const data=Buffer.alloc(i%11===0?0:i>=N?1024:128,i%251).toString('base64');
 return {lamports:10000000+i,data:[data,'base64'],owner:'11111111111111111111111111111111',executable:false,rentEpoch:0};
}
if(process.argv[2]==='generate'){
 const dir=resolve(process.argv[3]);mkdirSync(dir,{recursive:true});
 for(let i=0;i<N*2;i++){
  const a=account(i);if(a)writeFileSync(dir+'/'+i+'.json',JSON.stringify({pubkey:key(i),account:a}));
 }
 console.log(JSON.stringify({fixtureAccounts:N*2,missing:Math.ceil(N*2/7),noSigning:true}));
}
