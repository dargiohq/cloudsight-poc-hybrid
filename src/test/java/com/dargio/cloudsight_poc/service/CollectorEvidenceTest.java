package com.dargio.cloudsight_poc.service;

import org.junit.jupiter.api.Test;
import org.springframework.http.*;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestTemplate;
import java.lang.reflect.Constructor;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

class CollectorEvidenceTest {
    private static final String URL = "http://fixture.invalid";
    private static final String JOB = "00000000-0000-0000-0000-000000000001";
    private static final String POLL = URL+"/status/"+JOB;
    private static final Map<String,Object> ROW = Map.of("service","AZURE","inputEndpoint","functions-execution",
            "outputEndpoint","bandwidth-egress-gb","timestamp","2026-12-28T00:00:00Z","sourceReference","functions-summary");
    private static final String ACCEPTED = "{\"status\":\"ACCEPTED\",\"state\":\"ACCEPTED\",\"jobId\":\""+JOB+"\",\"pollPath\":\"/status/"+JOB+"\"}";
    private final CloudSightHybridClient client = new CloudSightHybridClient(new AuditTrailService());
    private final MockRestServiceServer transport = MockRestServiceServer.bindTo(
            (RestTemplate) Objects.requireNonNull(ReflectionTestUtils.getField(client,"restTemplate"))).build();

    private Map<String,Object> result(long count,List<Map<String,Object>> rows) {
        return Map.of("status","SUCCESS","response",Map.of("status","SUCCESS","stored",count,"results",rows));
    }
    private Map<String,Object> dispatch(Map<String,Object> receipt) {
        return Map.of("status","SUCCESS","result",receipt);
    }

    @SuppressWarnings("unchecked")
    private Map<String,Object> send() {
        return ReflectionTestUtils.invokeMethod(client,"postSingleCollectorPayload","AZURE",URL,Map.of("metricType","functions-summary"));
    }
    private Object scenario() throws Exception {
        Class<?> cl=Class.forName(CloudSightHybridClient.class.getName()+"$DemoScenario");
        Constructor<?> ctor=cl.getDeclaredConstructors()[0];
        ctor.setAccessible(true);
        return ctor.newInstance("fixture","AZURE","Fixture","Functions","functions-execution","bandwidth-egress-gb",
                URL,Map.of(),"metric","collector-replay",false,"Synthetic only");
    }
    @Test void empty202DoesNotLookLikeStorage() {
        transport.expect(requestTo(URL)).andExpect(method(HttpMethod.POST)).andRespond(withStatus(HttpStatus.ACCEPTED).body("{}").contentType(MediaType.APPLICATION_JSON));
        assertEquals("PENDING",send().get("status")); transport.verify();
    }
    @Test void empty200DoesNotLookLikeStorage() {
        transport.expect(requestTo(URL)).andRespond(withSuccess("{}",MediaType.APPLICATION_JSON));
        assertEquals("ERROR",send().get("status")); transport.verify();
    }
    @Test void pollErrorAndRateLimitAreTerminalNotReceipt() {
        for(String status:List.of("ERROR","RATE_LIMITED")) {
            transport.reset();
            transport.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.ACCEPTED).body(ACCEPTED).contentType(MediaType.APPLICATION_JSON));
            transport.expect(requestTo(POLL)).andExpect(method(HttpMethod.GET)).andRespond(withSuccess(
                    "{\"state\":\"COMPLETED\",\"status\":\""+status+"\",\"jobId\":\""+JOB+"\",\"result\":{\"status\":\""+status+"\"}}",MediaType.APPLICATION_JSON));
            Map<String,Object> outcome=send(); assertEquals(status,outcome.get("status"));
            assertTrue(CollectorEvidence.receiptRows(outcome).isEmpty()); transport.verify();
        }
    }
    @Test void pending202EvenWithMisleadingSuccessBodyRequiresPoll() {
        transport.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.ACCEPTED).body(ACCEPTED).contentType(MediaType.APPLICATION_JSON));
        transport.expect(requestTo(POLL)).andRespond(withStatus(HttpStatus.ACCEPTED).body(
                "{\"state\":\"COMPLETED\",\"status\":\"SUCCESS\",\"jobId\":\""+JOB+"\",\"result\":{\"status\":\"SUCCESS\",\"response\":{\"status\":\"SUCCESS\",\"stored\":0}}}").contentType(MediaType.APPLICATION_JSON));
        transport.expect(requestTo(POLL)).andRespond(withSuccess(
                "{\"state\":\"COMPLETED\",\"status\":\"ERROR\",\"jobId\":\""+JOB+"\",\"result\":{\"status\":\"ERROR\"}}",MediaType.APPLICATION_JSON));
        assertEquals("ERROR",send().get("status")); transport.verify();
    }
    @Test void successfulTerminalReceiptAndZeroNewRowsDistinguished() {
        transport.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.ACCEPTED).body(ACCEPTED).contentType(MediaType.APPLICATION_JSON));
        transport.expect(requestTo(POLL)).andRespond(withSuccess(
                "{\"state\":\"COMPLETED\",\"status\":\"SUCCESS\",\"jobId\":\""+JOB+"\",\"result\":{\"status\":\"SUCCESS\",\"response\":{\"status\":\"SUCCESS\",\"stored\":0,\"results\":[]}}}",MediaType.APPLICATION_JSON));
        Map<String,Object> outcome=send(); assertEquals("SUCCESS",outcome.get("status"));
        assertEquals(0,CollectorEvidence.stored(CollectorEvidence.map(outcome.get("result"))));
        assertTrue(CollectorEvidence.receiptRows(outcome).isEmpty()); transport.verify();
    }
    @Test void actualAcknowledgedPositiveReceiptKeepsRealFieldsAndNoIndependentProof() throws Exception {
        transport.expect(requestTo(URL)).andRespond(withStatus(HttpStatus.ACCEPTED).body(ACCEPTED).contentType(MediaType.APPLICATION_JSON));
        String completion=new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(Map.of(
                "state","COMPLETED","status","SUCCESS","jobId",JOB,"result",result(1,List.of(ROW))));
        transport.expect(requestTo(POLL)).andRespond(withSuccess(completion,MediaType.APPLICATION_JSON));
        Map<String,Object> outcome=send();
        assertEquals("SUCCESS",outcome.get("status"));
        assertEquals(1,CollectorEvidence.stored(CollectorEvidence.map(outcome.get("result"))));
        assertEquals(List.of(ROW),CollectorEvidence.receiptRows(outcome));
        Map<String,Object> verification=ReflectionTestUtils.invokeMethod(client,"verifyScenarioAfterDispatch",
                "fixture-token","fixture-user-key",scenario(),outcome);
        assertEquals("RECEIPT_ONLY",verification.get("status"));
        assertFalse(verification.containsKey("matchedLogs")); transport.verify();
    }
    @Test void malformedOrContradictoryAcknowledgementsFailClosed() {
        assertEquals("ERROR",CollectorEvidence.dispatchStatus(Map.of("status","SUCCESS")));
        assertEquals("ERROR",CollectorEvidence.dispatchStatus(Map.of("status","SUCCESS","response",Map.of("status","ERROR","stored",1))));
        assertEquals("ERROR",CollectorEvidence.dispatchStatus(result(2,List.of(ROW))));
        var contradictory=new LinkedHashMap<>(result(1,List.of(ROW)));contradictory.put("state","ERROR");
        assertEquals("ERROR",CollectorEvidence.dispatchStatus(contradictory));
        assertTrue(CollectorEvidence.receiptRows(dispatch(result(2,List.of(ROW,Map.of())))).isEmpty());
        assertEquals("ERROR",CollectorEvidence.dispatchStatus(Map.of("status","SUCCESS","response",Map.of("status","SUCCESS","stored",1.5))));
        assertEquals("ERROR",CollectorEvidence.terminalStatus(JOB,Map.of("jobId",JOB,"state","COMPLETED","status","ERROR","result",result(0,List.of()))));
        assertEquals("ERROR",CollectorEvidence.terminalStatus(JOB,Map.of("jobId","other","state","COMPLETED","status","SUCCESS","result",result(0,List.of()))));
        assertTrue(CollectorEvidence.receiptRows(Map.of("status","ERROR","result",result(1,List.of(ROW)))).isEmpty());
    }
    @Test void currentReceiptWithoutPersistentIdIsNotIndependentlyVerifiedOrInvented() throws Exception {
        Map<String,Object> receipt=dispatch(result(1,List.of(ROW)));
        Map<String,Object> verified=ReflectionTestUtils.invokeMethod(client,"verifyScenarioAfterDispatch",
                "fixture-token","fixture-user-key",scenario(),receipt);
        assertEquals("RECEIPT_ONLY",verified.get("status"));
        assertEquals("INGESTION_RECEIPT",verified.get("evidence"));
        assertReceiptOnlyMessage(verified);
        assertFalse(verified.containsKey("matchedLogs"));
        Map<String,Object> detail=CollectorEvidence.receiptRows(receipt).get(0);
        assertFalse(detail.containsKey("id")); assertFalse(detail.containsKey("inputUnits"));
        assertEquals(ROW,detail);
        transport.verify(); // no login or readback request for receipt without persistent ID
    }
    @Test void onlyPersistentIdsAndConsistentExactRowsCanMatch() {
        var withId=new LinkedHashMap<>(ROW);withId.put("id",JOB);
        var stale=new LinkedHashMap<>(withId);stale.put("id","00000000-0000-0000-0000-000000000002");
        var wrongScope=new LinkedHashMap<>(withId);wrongScope.put("service","GCP");
        assertTrue(CollectorEvidence.exactReadback(List.of(ROW),List.of(ROW)).isEmpty());
        assertTrue(CollectorEvidence.exactReadback(List.of(withId),List.of(stale)).isEmpty());
        assertTrue(CollectorEvidence.exactReadback(List.of(withId),List.of(wrongScope)).isEmpty());
        assertTrue(CollectorEvidence.exactReadback(List.of(withId),List.of(withId,withId)).isEmpty());
        assertEquals(List.of(withId),CollectorEvidence.exactReadback(List.of(withId),List.of(stale,withId)));
    }
    @Test void zeroStoredAndFailedResultHaveNoNewRunRows() throws Exception {
        Map<String,Object> zero=ReflectionTestUtils.invokeMethod(client,"verificationFromDispatch",scenario(),dispatch(result(0,List.of())),"fixture");
        assertEquals("NO_NEW_ROWS",zero.get("status"));assertFalse(zero.containsKey("matchedLogs"));
        Map<String,Object> fail=ReflectionTestUtils.invokeMethod(client,"verificationFromDispatch",scenario(),Map.of("status","RATE_LIMITED"),"fixture");
        assertEquals("SKIPPED",fail.get("status"));assertFalse(fail.containsKey("matchedLogs"));
        transport.verify();
    }

    private void assertReceiptOnlyMessage(Map<String,Object> evidence) {
        assertEquals("RECEIPT_ONLY", evidence.get("status"));
        assertEquals("INGESTION_RECEIPT", evidence.get("evidence"));
        assertEquals("Ingestion receipt acknowledged 1 newly stored row(s); independent current-run readback is not confirmed.", evidence.get("message"));
        assertFalse(evidence.containsKey("matchedLogs"));
    }

    @Test void mismatchedCollectorReadbackRemainsReceiptOnlyWithQualifiedMessage() throws Exception {
        ReflectionTestUtils.setField(client,"writeBaseUrl", URL);
        var withId=new LinkedHashMap<>(ROW);withId.put("id",JOB);
        var stale=new LinkedHashMap<>(withId);stale.put("id","00000000-0000-0000-0000-000000000002");
        String readback=new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(Map.of("status","SUCCESS","rows",List.of(stale)));
        transport.expect(org.springframework.test.web.client.ExpectedCount.times(8),
                requestTo(URL+"/api/collector/readback?service=AZURE&inputEndpoint=functions-execution&sourceReference=functions-summary&collector=&limit=5"))
                .andExpect(method(HttpMethod.GET)).andRespond(withSuccess(readback,MediaType.APPLICATION_JSON));
        Map<String,Object> evidence=ReflectionTestUtils.invokeMethod(client,"verifyScenarioViaCollectorReadback","fixture-user-key",scenario(),dispatch(result(1,List.of(withId))));
        assertReceiptOnlyMessage(evidence);
        assertEquals("Collector readback did not match the current receipt row IDs.",evidence.get("reason"));
        assertEquals(List.of(withId),evidence.get("receiptRows"));
        transport.verify();
    }

    @Test void positiveIdentifiableReceiptWithoutReadbackTokenRemainsReceiptOnly() throws Exception {
        var withId=new LinkedHashMap<>(ROW);withId.put("id",JOB);
        Map<String,Object> evidence=ReflectionTestUtils.invokeMethod(client,"verifyScenarioAfterDispatch",null,"",scenario(),dispatch(result(1,List.of(withId))));
        assertReceiptOnlyMessage(evidence);
        assertEquals("No workspace readback token was available.",evidence.get("reason"));
        transport.verify();
    }

    @Test void workspaceRowsRequireRealPageShapeAndRejectErrorPayload() {
        assertTrue(CollectorEvidence.workspaceRows(null).isEmpty());
        assertTrue(CollectorEvidence.workspaceRows(Map.of()).isEmpty());
        assertTrue(CollectorEvidence.workspaceRows(Map.of("status","ERROR","content",List.of(ROW))).isEmpty());
        assertTrue(CollectorEvidence.workspaceRows(Map.of("content",List.of(ROW,"invalid"))).isEmpty());
        assertEquals(List.of(),CollectorEvidence.workspaceRows(Map.of("content",List.of())).orElseThrow());
        assertEquals(List.of(ROW),CollectorEvidence.workspaceRows(Map.of("content",List.of(ROW))).orElseThrow());
        assertEquals(List.of(ROW),CollectorEvidence.workspaceRows(Map.of("status","SUCCESS","rows",List.of(ROW))).orElseThrow());
    }
}
