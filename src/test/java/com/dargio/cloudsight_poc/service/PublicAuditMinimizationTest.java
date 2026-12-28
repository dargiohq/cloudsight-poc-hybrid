package com.dargio.cloudsight_poc.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.http.HttpHeaders;

import java.nio.charset.StandardCharsets;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

class PublicAuditMinimizationTest {
    private final CloudSightHybridClient client = new CloudSightHybridClient(new AuditTrailService());
    @Test void publicAuditDoesNotRetainTransportCredentialOrOpaqueBody() {
        ReflectionTestUtils.invokeMethod(client,"record","azure-live-call","PUT",
            "https://fixture.invalid/object?synthetic-signature=fixture-only",
            Map.of("Authorization","fixture-only"),Map.of("opaque","fixture-only"),403,"fixture-only");
        Map<String,Object> event=client.audit().get(0);
        assertEquals("https://blob.core.windows.net/REDACTED",event.get("url"));
        assertEquals(403,event.get("responseStatus"));
        assertEquals(Map.of(),event.get("headers"));
        assertEquals(Map.of(),event.get("requestBody"));
        assertEquals(Map.of(),event.get("responseBody"));
        assertFalse(event.toString().contains("fixture-only"));
    }

    @Test void knownReceiptEvidenceRemainsWithoutRawRowsOrHeaders() {
        Map<String,Object> receipt=Map.of("status","SUCCESS","response",
            Map.of("status","SUCCESS","stored",1,"results",List.of(Map.of("service","AWS","opaque","fixture-only"))));
        ReflectionTestUtils.invokeMethod(client,"record","hybrid-collector-realtime","POST",
            "https://fixture.invalid/api/collector/events?token=fixture-only",Map.of(),Map.of(),200,receipt);
        Map<String,Object> event=client.audit().get(0);
        assertEquals("https://fixture.invalid/api/collector/events",event.get("url"));
        assertEquals(Map.of("status","SUCCESS","response",Map.of("status","SUCCESS","stored",1L)),event.get("responseBody"));
        assertFalse(event.toString().contains("fixture-only"));
    }

    @Test void classifiedErrorDoesNotEchoProviderResponseOrRequest() {
        var failure=new RestClientResponseException("fixture-only",403,"fixture-only",new HttpHeaders(),
                "fixture-only".getBytes(StandardCharsets.UTF_8),StandardCharsets.UTF_8);
        String message=ReflectionTestUtils.invokeMethod(client,"publicFailure",failure);
        assertEquals("Upstream request failed (HTTP 403).",message);
        assertFalse(message.contains("fixture-only"));
    }
}
