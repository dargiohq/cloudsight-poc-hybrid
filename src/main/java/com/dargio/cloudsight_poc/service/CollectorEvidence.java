package com.dargio.cloudsight_poc.service;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/** Distinguishes transport/job completion from an explicit ingestion receipt. */
final class CollectorEvidence {
    private CollectorEvidence() {}

    static String status(Object value) {
        return value instanceof String text ? text.trim().toUpperCase(Locale.ROOT) : "UNKNOWN";
    }

    static boolean pending(int http, Map<String,Object> payload) {
        return http == 202 || Set.of("ACCEPTED","RUNNING","PENDING").contains(status(payload.get("state")))
                || Set.of("ACCEPTED","RUNNING","PENDING").contains(status(payload.get("status")));
    }

    static String dispatchStatus(Map<String,Object> result) {
        String advertised = status(result.get("status"));
        if ("SUCCESS".equals(advertised)) {
            return !result.containsKey("state") && !result.containsKey("jobId") && stored(result) >= 0 ? "SUCCESS" : "ERROR";
        }
        return Set.of("RATE_LIMITED","ERROR","PENDING","DRY_RUN","RETIRED","SKIPPED").contains(advertised)
                ? advertised : "ERROR";
    }

    static String terminalStatus(String expectedJobId, Map<String,Object> job) {
        Map<String,Object> result = map(job.get("result"));
        if (!"COMPLETED".equals(status(job.get("state"))) || expectedJobId.isBlank()
                || !expectedJobId.equals(job.get("jobId"))
                || !status(job.get("status")).equals(status(result.get("status")))) {
            return "ERROR";
        }
        return dispatchStatus(result);
    }

    /** A nonnegative count is required; zero means acknowledged, no new rows. */
    static long stored(Map<String,Object> result) {
        if (!"SUCCESS".equals(status(result.get("status"))) || result.containsKey("state") || result.containsKey("jobId")) return -1;
        Map<String,Object> response = map(result.get("response"));
        if (!"SUCCESS".equals(status(response.get("status"))) || !(response.get("stored") instanceof Number n)) return -1;
        try {
            long count = new BigDecimal(n.toString()).longValueExact();
            if (count < 0) return -1;
            Object rows = response.get("results");
            if (rows != null && (!(rows instanceof List<?> list) || list.size() != count
                    || list.stream().anyMatch(row -> !(row instanceof Map<?,?>)))) return -1;
            return count;
        } catch (ArithmeticException | NumberFormatException ex) {
            return -1;
        }
    }

    static List<Map<String,Object>> receiptRows(Map<String,Object> dispatch) {
        if (!"SUCCESS".equals(status(dispatch.get("status")))) return List.of();
        Map<String,Object> result = map(dispatch.get("result"));
        if (stored(result) <= 0) return List.of();
        List<Map<String,Object>> detail = rows(map(result.get("response")).get("results"));
        return detail.size() == stored(result) && detail.stream().allMatch(row ->
                List.of("service","inputEndpoint","outputEndpoint","timestamp").stream()
                        .allMatch(key -> row.get(key) instanceof String text && !text.isBlank()))
                ? detail : List.of();
    }

    /** A workspace page is independent retrieval, not proof of any current run. */
    static Optional<List<Map<String,Object>>> workspaceRows(Map<String,Object> payload) {
        if (payload == null || (payload.containsKey("status") && !"SUCCESS".equals(status(payload.get("status"))))) return Optional.empty();
        Object content = payload.containsKey("content") ? payload.get("content") : payload.get("rows");
        if (!(content instanceof List<?> list) || list.stream().anyMatch(row -> !(row instanceof Map<?,?>))) return Optional.empty();
        return Optional.of(rows(content));
    }

    static List<Map<String,Object>> rows(Object value) {
        if (!(value instanceof List<?> list)) return List.of();
        return list.stream().filter(Map.class::isInstance).map(CollectorEvidence::map).toList();
    }

    // Existing backend acknowledgement does not provide a persistent usage row ID.
    // Matching endpoint/time/source text is not independent current-run verification.
    static boolean identifiable(List<Map<String,Object>> rows) {
        Set<String> ids = new HashSet<>();
        return !rows.isEmpty() && rows.stream().allMatch(row -> {
            Object value = row.get("id");
            if (!(value instanceof String id)) return false;
            try {
                return UUID.fromString(id).toString().equalsIgnoreCase(id) && ids.add(id.toLowerCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                return false;
            }
        });
    }

    static List<Map<String,Object>> exactReadback(List<Map<String,Object>> receipt, List<Map<String,Object>> candidates) {
        if (!identifiable(receipt)) return List.of();
        Map<String,List<Map<String,Object>>> byId = candidates.stream()
                .filter(row -> row.get("id") instanceof String)
                .collect(Collectors.groupingBy(row -> ((String)row.get("id")).toLowerCase(Locale.ROOT)));
        List<Map<String,Object>> matching = new ArrayList<>();
        for (Map<String,Object> row : receipt) {
            List<Map<String,Object>> found = byId.get(((String)row.get("id")).toLowerCase(Locale.ROOT));
            if (found == null || found.size() != 1 || contradicts(row, found.get(0))) return List.of();
            matching.add(found.get(0));
        }
        return matching;
    }

    private static boolean contradicts(Map<String,Object> receipt, Map<String,Object> row) {
        for (String key : List.of("service","inputEndpoint","outputEndpoint","collectorName","sourceType",
                "sourceReference","regionCode","deploymentEnvironment","cloudAccountIdentifier","timestamp")) {
            if (receipt.get(key) != null && !Objects.equals(receipt.get(key), row.get(key))) return true;
        }
        return false;
    }

    @SuppressWarnings("unchecked")
    static Map<String,Object> map(Object value) {
        return value instanceof Map<?,?> map ? new LinkedHashMap<>((Map<String,Object>) map) : Map.of();
    }
}
