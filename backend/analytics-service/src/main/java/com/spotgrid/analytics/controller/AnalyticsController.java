package com.spotgrid.analytics.controller;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/analytics")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AnalyticsController {

    @GetMapping("/city-overview")
    public ResponseEntity<?> getCityOverview() {
        // Mock city-wide KPIs
        Map<String, Object> stats = Map.of(
            "totalActiveParkers", 12450,
            "averageOccupancy", 82.4,
            "dailyRevenue", 450000.00,
            "co2SavedKg", 3450.5,
            "violations", 112
        );
        return ResponseEntity.ok(stats);
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> exportReport() {
        String csvContent = "Date,TotalParkers,AvgOccupancy,Revenue,CO2Saved\n" +
                            "2026-08-01,12000,80.1,420000,3100\n" +
                            "2026-08-02,12200,81.0,430000,3200\n" +
                            "2026-08-03,12450,82.4,450000,3450\n";
        byte[] output = csvContent.getBytes();
        
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=city_parking_report.csv");
        headers.set(HttpHeaders.CONTENT_TYPE, "text/csv");
        
        return ResponseEntity.ok()
                .headers(headers)
                .contentLength(output.length)
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(output);
    }
}
