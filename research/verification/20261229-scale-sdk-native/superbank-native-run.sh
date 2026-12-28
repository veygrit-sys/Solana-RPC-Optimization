#!/usr/bin/env bash
set -euo pipefail
root="$(realpath "${1:?official release files directory}")"
ch="$(realpath "${2:?verified ClickHouse executable}")"
tmp="$(mktemp -d)"; p1=""; p2=""
cleanup(){ for p in "$p2" "$p1"; do if [ -n "$p" ]; then kill "$p" 2>/dev/null || true; wait "$p" 2>/dev/null || true; fi; done; rm -rf -- "$tmp"; }
trap cleanup EXIT
mkdir -p "$tmp/data" "$tmp/tmp" "$tmp/user_files" "$tmp/home"
cat > "$tmp/config.xml" <<XML
<clickhouse>
 <logger><level>warning</level><console>true</console></logger>
 <listen_host>127.0.0.1</listen_host><http_port>18123</http_port><tcp_port>19000</tcp_port>
 <path>$tmp/data/</path><tmp_path>$tmp/tmp/</tmp_path><user_files_path>$tmp/user_files/</user_files_path>
 <users_config>users.xml</users_config><default_database>default</default_database>
 <max_server_memory_usage>1500000000</max_server_memory_usage>
 <background_pool_size>4</background_pool_size><background_schedule_pool_size>8</background_schedule_pool_size>
 <merge_tree><number_of_free_entries_in_pool_to_execute_mutation>2</number_of_free_entries_in_pool_to_execute_mutation><number_of_free_entries_in_pool_to_execute_optimize_entire_partition>2</number_of_free_entries_in_pool_to_execute_optimize_entire_partition><number_of_free_entries_in_pool_to_lower_max_size_of_merge>2</number_of_free_entries_in_pool_to_lower_max_size_of_merge></merge_tree><mark_cache_size>16777216</mark_cache_size>
</clickhouse>
XML
cat > "$tmp/users.xml" <<'XML'
<clickhouse><profiles><default><max_threads>4</max_threads><max_memory_usage>500000000</max_memory_usage></default></profiles><users><default><password></password><networks><ip>127.0.0.1</ip></networks><profile>default</profile><quota>default</quota></default></users><quotas><default><interval><duration>3600</duration><queries>0</queries><errors>0</errors><result_rows>0</result_rows><read_rows>0</read_rows><execution_time>0</execution_time></interval></default></quotas></clickhouse>
XML
HOME="$tmp/home" "$ch" server --config-file="$tmp/config.xml" >"$tmp/ch.log" 2>&1 & p1=$!
ok=0;for i in $(seq 1 30);do if ! kill -0 "$p1" 2>/dev/null;then grep -E "Exception:|Code:|Error" "$tmp/ch.log" | head -8; tail -10 "$tmp/ch.log" >&2;exit 1;fi;if curl -fsS --max-time 1 http://127.0.0.1:18123/ping 2>/dev/null | grep -q Ok;then ok=1;break;fi;sleep 1;done
if [ "$ok" != 1 ];then grep -E "Exception:|Code:|Error" "$tmp/ch.log" | head -8; tail -10 "$tmp/ch.log" >&2;exit 1;fi
for x in transactions blocks_metadata gsfa signatures;do "$ch" client --host 127.0.0.1 --port 19000 --multiquery < "$root/ddl/local/$x.sql";done
"$ch" client --host 127.0.0.1 --port 19000 --multiquery <<'SQL'
INSERT INTO default.transactions (signature,slot,slot_idx,tx_signatures,meta_status_ok)
SELECT toFixedString(unhex(lpad(hex(number+1),128,'0')),64),20,number,[toFixedString(unhex(lpad(hex(number+1),128,'0')),64)],1 FROM numbers(2048) WHERE number%7!=0;
INSERT INTO default.blocks_metadata (slot,parent_slot,block_height,executed_transaction_count) VALUES (20,19,20,1755),(40,39,40,0);
SQL
HOME="$tmp/home" RPC_HOST=127.0.0.1 RPC_PORT=18898 METRICS_HOST=127.0.0.1 METRICS_PORT=19998 CLICKHOUSE_URL=http://127.0.0.1:18123 CLICKHOUSE_DATABASE=default CLICKHOUSE_CLUSTER="" RUST_LOG=warn "$root/superbank-rpc" >"$tmp/rpc.log" 2>&1 & p2=$!
ok=0;for i in $(seq 1 40);do if ! kill -0 "$p2" 2>/dev/null;then tail -35 "$tmp/rpc.log" >&2;exit 1;fi;if curl -sS --max-time 1 -H 'Content-Type: application/json' -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' http://127.0.0.1:18898 2>/dev/null | grep -q '"ok"';then ok=1;break;fi;sleep 1;done
if [ "$ok" != 1 ];then tail -35 "$tmp/rpc.log" >&2;exit 1;fi
"$ch" client --host 127.0.0.1 --port 19000 --query 'SELECT version(),count() FROM default.signatures' >&2
node "${3:-superbank-native-bench.mjs}"
