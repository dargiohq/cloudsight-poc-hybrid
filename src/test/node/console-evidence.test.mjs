import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";

const source=readFileSync(new URL("../../main/resources/static/console.js",import.meta.url),"utf8");
const startup=source.lastIndexOf("\nbindPageNavigation();\n");
assert(startup>0,"only autonomous startup is removed");
const program=source.slice(0,startup);
function setup(preview=false){
  const nodes=new Map();
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:"",textContent:"",className:"",value:"",dataset:{},addEventListener(){},querySelectorAll(){return[];},classList:{toggle(){},add(){},remove(){}}});return nodes.get(id);};
  const context=vm.createContext({console,URL,URLSearchParams,Intl,Date,
    window:{location:{protocol:preview?"file:":"https:",hostname:"fixture.invalid",hash:"",search:""},history:{},addEventListener(){}},
    document:{getElementById:node,addEventListener(){},querySelectorAll(){return[];}},
    fetch(){throw Error("All live requests forbidden by fixture");}
  });
  vm.runInContext(program,context);
  return {context,node,run:script=>vm.runInContext(script,context)};
}
const id="00000000-0000-0000-0000-000000000001";
const row={service:"AZURE",timestamp:"2026-12-28T00:00:00Z",inputEndpoint:"functions-execution",outputEndpoint:"bandwidth-egress-gb"};
const scenario={id:"fixture",provider:"AZURE",serviceFamily:"Functions",primaryEndpoint:"functions-execution",executionMode:"collector-replay"};
function response(stored,rows,verification={status:"RECEIPT_ONLY",evidence:"INGESTION_RECEIPT"}) {
  return {scenario:{id:"fixture",provider:"AZURE"},dispatch:{status:"SUCCESS",result:{status:"SUCCESS",response:{status:"SUCCESS",stored,results:rows}}},verification};
}
function call(run,name,...args){return run(`${name}(${args.map(arg=>JSON.stringify(arg)).join(",")})`);}
test("pending, failed and unknown never acknowledge storage or show receipt/readback rows",()=>{
 const {run}=setup();
 for(const status of ["PENDING","ACCEPTED","RUNNING","ERROR","RATE_LIMITED","UNKNOWN","DRY_RUN"]){
  const result={dispatch:{status,result:{status:"SUCCESS",response:{status:"SUCCESS",stored:1,results:[row]}}},verification:{status:"SUCCESS",matchedLogs:[row]}};
  assert.equal(call(run,"confirmedStored",result),null);assert.equal(call(run,"rowsForResult",result,scenario).length,0);assert.notEqual(call(run,"runOutcome",result).tone,"success");
 }
});
test("explicit well-formed receipt is required; missing count/mismatched details unconfirmed",()=>{
 const {run}=setup();assert.equal(call(run,"confirmedStored",{dispatch:{status:"SUCCESS",result:{status:"SUCCESS"}}}),null);
 assert.equal(call(run,"confirmedStored",response(2,[row])),null);
});
test("receipt-only detail preserves missing units and ID, has neutral evidence",()=>{
 const {run}=setup(),result=response(1,[row]);assert.equal(call(run,"confirmedStored",result),1);
 const rows=call(run,"rowsFromDispatch",result,scenario);assert.equal(rows[0].id,undefined);assert.equal(rows[0].inputUnits,undefined);
 assert.equal(rows[0].status,"Receipt detail");assert.equal(call(run,"verificationLabel",result),"RECEIPT_ONLY");assert.equal(call(run,"runOutcome",result).tone,"warn");
 assert.match(call(run,"evidenceMessage",result),/not confirmed/);
});
test("explicit zero is no new rows, not a verified match",()=>{
 const {run}=setup(),result=response(0,[],{status:"NO_NEW_ROWS",evidence:"INGESTION_RECEIPT"});
 assert.equal(call(run,"confirmedStored",result),0);assert.equal(call(run,"verificationLabel",result),"NO_NEW_ROWS");assert.equal(call(run,"rowsForResult",result,scenario).length,0);
});
test("current-run verification matches exact unique IDs and rejects contradictory scope or historical match",()=>{
 const {run}=setup(),receipt={...row,id},exact=response(1,[receipt],{status:"SUCCESS",evidence:"INDEPENDENT_READBACK",matchedLogs:[receipt]});
 assert.equal(call(run,"independentlyVerified",exact),true);assert.equal(call(run,"runOutcome",exact).tone,"success");
 for(const candidate of [{...receipt,id:"00000000-0000-0000-0000-000000000002"},{...receipt,service:"AWS"},row]){
  const result=response(1,[receipt],{status:"SUCCESS",evidence:"INDEPENDENT_READBACK",matchedLogs:[candidate]});
  assert.equal(call(run,"independentlyVerified",result),false);assert.equal(call(run,"rowsFromVerification",result,scenario).length,0);
 }
});
test("old success claim cannot turn receipt-only or failed narrative green",()=>{
 const {run,node}=setup(),old=response(1,[row],{status:"SUCCESS",message:"Product verification matched old row."});
 call(run,"renderResultSummary",old,scenario);call(run,"renderResultNarrative",old,scenario);
 assert.match(node("resultSummary").innerHTML,/RECEIPT_ONLY/);assert.doesNotMatch(node("resultNarrative").innerHTML,/Product verification matched/);
 const failed={dispatch:{status:"ERROR"},verification:{status:"SUCCESS",matchedLogs:[row]}};
 call(run,"renderResultSummary",failed,scenario);assert.match(node("resultSummary").innerHTML,/UNCONFIRMED/);
});
test("current usage table uses only qualified receipt/readback and missing values stay unknown",()=>{
 const {run,node}=setup();call(run,"renderUsageTable",response(1,[row]),scenario);
 assert.match(node("usageTableMeta").textContent,/receipt details only/);
 assert.match(node("usageTableBody").innerHTML,/Receipt detail/);
 assert.equal(call(run,"formatCount",null),"—");
 call(run,"renderUsageTable",{dispatch:{status:"ERROR"},verification:{matchedLogs:[row]}},scenario);
 assert.doesNotMatch(node("usageTableBody").innerHTML,/Receipt detail/);
});
test("workspace captured page error cannot show current receipt as independent usage",async()=>{
 const {run,context}=setup();run("state.capturedRows=[{service:'prior'}];state.capturedRowsLoaded=true;state.lastRun="+JSON.stringify(response(1,[row]))+";renderCapturedRowsTable=()=>{};renderRawJsonPanel=()=>{};renderApiExplorer=()=>{};json=async()=>({status:'ERROR',rows:[{service:'fake'}]});");
 await vm.runInContext("loadCapturedRows({force:true})",context);
 assert.equal(run("state.capturedRows.length"),0);assert.equal(run("state.capturedRowsLoaded"),false);assert.match(run("state.capturedRowsError"),/unavailable/i);
});
test("audit and flow distinguish HTTP transport from ingestion and actual exact verification",()=>{
 const {run}=setup(),event={integrationOption:"hybrid-collector-realtime",url:"http://fixture.invalid"};
 assert.match(call(run,"auditMessage",{...event,responseStatus:202,responseBody:{state:"ACCEPTED"}}),/queued or pending.*unconfirmed/);
 assert.match(call(run,"auditMessage",{...event,responseStatus:200,responseBody:{state:"COMPLETED",status:"ERROR",result:{status:"ERROR"}}}),/did not confirm/);
 assert.match(call(run,"auditMessage",{...event,responseStatus:200,url:"http://fixture.invalid/api/collector/readback"}),/exact row ID match/);
 const flow=call(run,"buildFlowItems",scenario,{dispatch:{status:"ERROR"}});
 assert.match(flow[0].body,/Synthetic.*not an actual provider operation/);assert.match(flow[2].body,/No newly stored rows/);
});
test("no-charge simulator never falls back to a live or different-provider scenario",()=>{
 const {run}=setup();
 run("state.models="+JSON.stringify([{provider:"AZURE",liveScenario:{id:"azure-blob-live",provider:"AZURE",executionMode:"live-provider-call"},serviceScenarios:[]},{provider:"AWS",serviceScenarios:[{id:"aws-s3",provider:"AWS",executionMode:"collector-replay"}]}]));
 assert.equal(call(run,"simulatorScenarioFor","AZURE"),null);assert.equal(call(run,"simulatorScenarioFor","AWS").id,"aws-s3");
});
test("static sample is explicitly synthetic and never counted as storage",()=>{
 const {run}=setup(true),sample=call(run,"buildPreviewResult",scenario);
 assert.equal(sample.syntheticPreview,true);assert.equal(call(run,"confirmedStored",sample),null);
 assert.equal(call(run,"independentlyVerified",sample),false);assert.equal(call(run,"verificationLabel",sample),"SYNTHETIC_PREVIEW");
 assert.match(call(run,"evidenceMessage",sample),/no provider call/);
});
test("prior run cannot appear on a different selected scenario",()=>{
 const {run}=setup();run("state.lastRun="+JSON.stringify({...response(1,[row]),scenario:{id:"other",provider:"AZURE"}})+";state.lastRunScenarioId='other';");
 assert.equal(call(run,"currentScenarioResult",scenario),null);
});

test("API explorer evidence preview never invents cost, timestamp, latency or persistent ID",()=>{
 const {run,node}=setup(),result=response(1,[row]);
 call(run,"renderApiExplorer",result,scenario);
 const body=JSON.parse(node("apiExplorerResponse").textContent);
 assert.equal(body.status,"RECEIPT_ONLY");assert.equal(body.data[0].calculatedCost,undefined);
 assert.notEqual(node("apiExplorerStatus").textContent,"200 OK");
 assert.equal(node("apiExplorerLatency").textContent,"Evidence status");
 assert.equal(call(run,"explorerRowsPayload",[row]).data[0].id,null);
});
test("empty configured demo set cannot report success or retain prior current run",async()=>{
 const {run,context,node}=setup();run("state.models=[];state.lastRun="+JSON.stringify(response(1,[row]))+";setActivePage=()=>{};loadAll=async()=>{};loadCapturedRows=async()=>{};");
 await vm.runInContext("runRealtime()",context);
 assert.equal(run("state.lastRun"),null);
 assert.match(node("runStatusBanner").textContent,/No configured live providers.*no storage or verification/);
 assert.match(node("runStatusBanner").className,/warn/);
});


test("static playground copy distinguishes evidence and live actions, with refreshed asset version",()=>{
 const html=readFileSync(new URL("../../main/resources/static/console.html",import.meta.url),"utf8");
 assert.match(html,/console\.js\?v=24/);
 assert.match(html,/independently verified rows, ingestion receipts/);
 assert.match(html,/live provider actions may incur charges/i);
 assert.match(html,/A receipt alone is not\s+verified storage/);
 assert.match(html,/id="apiExplorerStatus" class="status-chip">Not run/);
 assert.match(html,/id="apiExplorerLatency" class="muted">—/);
 assert.doesNotMatch(html,/Each test uses bundled provider-style|shows the stored CloudSight row|>200 OK<|>317 ms</);
});


test("collector endpoint only links absolute credential-free HTTP(S) URLs",()=>{
 const {run}=setup();
 assert.equal(call(run,"safeHttpUrl","https://fixture.invalid/collector"),"https://fixture.invalid/collector");
 assert.equal(call(run,"safeHttpUrl","http://127.0.0.1:8080/health"),"http://127.0.0.1:8080/health");
 for(const value of ["mailto:fixture@example.invalid","file:///fixture","//fixture.invalid/path","http:fixture.invalid","https://fixture-user@fixture.invalid/","\t https://fixture.invalid/",null]){
  assert.equal(call(run,"safeHttpUrl",value),null);
  const html=call(run,"collectorEndpointMarkup",value);
  assert.match(html,/Collector URL unavailable/);assert.doesNotMatch(html,/<a |href=/);
 }
 const html=call(run,"collectorEndpointMarkup","https://fixture.invalid/path?a=1&b=2");
 assert.match(html,/href="https:\/\/fixture\.invalid\/path\?a=1&amp;b=2"/);assert.match(html,/noopener noreferrer/);
});

test("hero count containing markup-like text stays escaped",()=>{
 const {run,node}=setup();
 call(run,"renderHeroStats",{cloudSight:{connections:{collectorSummary:{healthyCollectors:"<fixture> & text"}}}});
 const html=node("heroStats").innerHTML;
 assert.match(html,/&lt;fixture&gt; &amp; text/);assert.doesNotMatch(html,/<fixture>/);
});

test("scenario selection attributes encode quote and angle characters",()=>{
 const {run,node}=setup();
 run('state.models=[{provider:"AZURE",collector:{collectorUrl:"https://fixture.invalid"},setup:{},catalog:{},serviceScenarios:[{id:"fixture\\\"<text>",provider:"AZURE",serviceFamily:"Functions",title:"Fixture",primaryEndpoint:"functions-execution",executionMode:"collector-replay"}]}];state.selectedProvider="AZURE";state.selectedScenarioId=null;renderSelectedProvider();renderOverviewPopularTests();');
 assert.match(node("scenarioList").innerHTML,/data-scenario-select="fixture&quot;&lt;text&gt;"/);
 assert.match(node("overviewPopularTests").innerHTML,/data-overview-scenario="fixture&quot;&lt;text&gt;"/);
});

test("CSV encodes formula-like text as literal and preserves quoted ordinary and true numeric values",()=>{
 const {run}=setup();
 for(const value of ["=fixture","+fixture","-fixture","@fixture","  =fixture","＝fixture","\tfixture","\rfixture"]){
  assert.equal(call(run,"csvValue",value),'"\''+value+'"');
 }
 assert.equal(call(run,"csvValue",-12.34),'"-12.34"');
 assert.equal(call(run,"csvValue",3),'"3"');
 assert.equal(call(run,"csvValue",'plain,"quoted"'),'"plain,""quoted"""');
});
