import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";

const source=readFileSync(new URL("../../main/resources/static/console.js",import.meta.url),"utf8");
const program=source.replace(/loadAll\(\)\.then\(\(\) => \{\s*renderAll\(\);\s*\}\);\s*$/,"");
assert.notEqual(program,source,"only the autonomous startup request is disabled in fixture");
function setup(){
  const nodes=new Map();
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{innerHTML:"",textContent:"",value:"",addEventListener(){},classList:{toggle(){},add(){},remove(){}}});
    return nodes.get(id);
  };
  const context=vm.createContext({
    console,URL,Intl,Date,
    window:{location:{protocol:"https:",hash:""},addEventListener(){}},
    document:{getElementById:node,addEventListener(){},querySelectorAll(){return [];}},
    fetch(){throw Error("All live requests forbidden in offline console fixture");}
  });
  vm.runInContext(program,context);
  return {context,node,run:script=>vm.runInContext(script,context)};
}
const id="00000000-0000-0000-0000-000000000001";
const receiptRow={service:"AZURE",timestamp:"2026-12-28T00:00:00Z",inputEndpoint:"functions-execution",outputEndpoint:"bandwidth-egress-gb"};
function response(stored,rows,verification={status:"RECEIPT_ONLY",evidence:"INGESTION_RECEIPT"}){
  return {scenario:{id:"fixture"},dispatch:{status:"SUCCESS",result:{status:"SUCCESS",response:{status:"SUCCESS",stored,results:rows}}},verification};
}
function call(run,name,...args){return run(`${name}(${args.map(arg=>JSON.stringify(arg)).join(",")})`);}
const scenario={id:"fixture",provider:"AZURE",serviceFamily:"Functions",executionMode:"collector-replay"};
test("queued, failed, rate-limited and unknown never acknowledge storage",()=>{
  const {run}=setup();
  for(const status of ["PENDING","ACCEPTED","RUNNING","ERROR","RATE_LIMITED","UNKNOWN","DRY_RUN"]){
    const data={dispatch:{status,result:{status:"SUCCESS",response:{status:"SUCCESS",stored:1,results:[receiptRow]}}},verification:{status:"SUCCESS",matchedLogs:[receiptRow]}};
    assert.equal(call(run,"confirmedStored",data),null);
    assert.equal(call(run,"rowsFromDispatch",data,scenario).length,0);
    assert.equal(call(run,"rowsFromVerification",data,scenario).length,0);
    assert.notEqual(call(run,"runOutcome",data).tone,"success");
  }
});
test("transport success without explicit well-formed receipt remains unconfirmed",()=>{
  const {run}=setup();
  assert.equal(call(run,"confirmedStored",{dispatch:{status:"SUCCESS",result:{status:"SUCCESS"}}}),null);
  assert.equal(call(run,"confirmedStored",response(2,[receiptRow])),null);
});
test("receipt-only positive count shows unknown units, no invented ID and no independent verify",()=>{
  const {run}=setup(), data=response(1,[receiptRow]);
  assert.equal(call(run,"confirmedStored",data),1);
  assert.equal(call(run,"independentlyVerified",data),false);
  assert.match(call(run,"evidenceMessage",data),/acknowledged 1 newly stored.*not confirmed/);
  const rows=call(run,"rowsFromDispatch",data,scenario);
  assert.equal(rows[0].units,"- / -"); assert.equal(rows[0].status,"Receipt detail");
  assert.equal(rows[0].raw.id,undefined);
  assert.equal(call(run,"runOutcome",data).tone,"warn");
});
test("zero-row receipt is acknowledged, not a new verified row",()=>{
  const {run}=setup(), data=response(0,[],{status:"NO_NEW_ROWS",evidence:"INGESTION_RECEIPT"});
  assert.equal(call(run,"confirmedStored",data),0);
  assert.match(call(run,"evidenceMessage",data),/no newly stored rows/);
  assert.equal(call(run,"rowsFromDispatch",data,scenario).length,0);
});
test("independent verification requires exact persistent IDs, not old matching endpoint",()=>{
  const {run}=setup(), row={...receiptRow,id};
  const exact=response(1,[row],{status:"SUCCESS",evidence:"INDEPENDENT_READBACK",matchedLogs:[row]});
  assert.equal(call(run,"independentlyVerified",exact),true);
  assert.equal(call(run,"runOutcome",exact).tone,"success");
  const stale={...row,id:"00000000-0000-0000-0000-000000000002"};
  assert.equal(call(run,"independentlyVerified",response(1,[row],{status:"SUCCESS",evidence:"INDEPENDENT_READBACK",matchedLogs:[stale]})),false);
  assert.equal(call(run,"independentlyVerified",response(1,[receiptRow],{status:"SUCCESS",evidence:"INDEPENDENT_READBACK",matchedLogs:[receiptRow]})),false);
});
test("audit text identifies queued status, failed terminal and independent readback query",()=>{
  const {run}=setup();
  const event={integrationOption:"hybrid-collector-realtime",url:"http://fixture.invalid"};
  assert.match(call(run,"auditMessage",{...event,responseStatus:202,responseBody:{status:"ACCEPTED"}}),/queued or pending.*unconfirmed/);
  assert.match(call(run,"auditMessage",{...event,responseStatus:200,responseBody:{state:"COMPLETED",status:"RATE_LIMITED",result:{status:"RATE_LIMITED"}}}),/rate-limited.*unconfirmed/);
  assert.match(call(run,"auditMessage",{...event,responseStatus:200,responseBody:{state:"COMPLETED",status:"ERROR",result:{status:"ERROR"}}}),/did not confirm/);
  assert.match(call(run,"auditMessage",{...event,responseStatus:200,url:"http://fixture.invalid/api/collector/readback",responseBody:{status:"SUCCESS"}}),/requires an exact row ID match/);
});
test("synthetic trigger is labeled replay, does not claim provider call for error",()=>{
  const {run}=setup();
  const flow=call(run,"buildFlowItems",scenario,{dispatch:{status:"ERROR"}});
  assert.match(flow[0].body,/Synthetic.*not an actual provider operation/);
  assert.match(flow[2].body,/No newly stored rows/);
});
test("empty selected demo set cannot report all providers stored or verified",async()=>{
  const {context,node,run}=setup();
  run('state.models = []; activateView=()=>{}; renderAll=()=>{}; loadAudit=async()=>{}; loadCapturedRows=async()=>{};');
  await vm.runInContext("runDemoSet()",context);
  assert.equal(run("state.lastRun.status"),"SKIPPED");
  assert.match(node("runStatusBanner").textContent,/No configured live providers.*no storage or verification/);
  assert.match(node("runStatusBanner").className,/warn/);
});
test("unknown units and costs are not rendered as zero",()=>{
  const {run}=setup();
  assert.equal(call(run,"formatCount",null),"-");assert.equal(call(run,"formatMoney",null),"-");
});

test("old API claims of successful verification do not turn receipt-only or failed narrative green",()=>{
  const {run,node}=setup();
  run('state.selectedProvider="AZURE"; state.selectedScenarioId="fixture"; state.models='+JSON.stringify([{provider:"AZURE",allScenarios:[scenario]}]));
  const misleading=response(1,[receiptRow],{status:"SUCCESS",message:"Product verification matched the latest stored row."});
  call(run,"renderResultSummary",misleading);
  assert.match(node("resultSummary").innerHTML,/RECEIPT_ONLY/);
  assert.doesNotMatch(node("resultNarrative").innerHTML,/Product verification matched/);
  const failed={scenario:{id:"fixture"},dispatch:{status:"ERROR"},verification:{status:"SUCCESS",message:"Product verification matched"}};
  call(run,"renderResultSummary",failed);
  assert.match(node("resultSummary").innerHTML,/UNCONFIRMED/);
  assert.doesNotMatch(node("resultNarrative").innerHTML,/Product verification matched/);
});
test("selecting a different scenario cannot show the prior run as current proof",()=>{
  const {run,node}=setup();
  run('state.selectedProvider="AZURE"; state.selectedScenarioId="fixture"; state.models='+JSON.stringify([{provider:"AZURE",allScenarios:[scenario]}]));
  const old={...response(1,[receiptRow]),scenario:{id:"other"}};
  call(run,"renderResultSummary",old);
  assert.match(node("resultNarrative").innerHTML,/Ready to run/);
  assert.equal(call(run,"selectLatestRunRow",old,scenario),null);
});
