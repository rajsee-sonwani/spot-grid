package com.spotgrid.admin.controller;

import com.spotgrid.admin.repository.OperatorProfileRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/operators")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AdminController {

    @Autowired
    private OperatorProfileRepository operatorProfileRepository;

    @GetMapping("/{userId}/dashboard")
    public ResponseEntity<?> getDashboardStats(@PathVariable UUID userId) {
        return operatorProfileRepository.findByUserId(userId).map(profile -> {
            // Mocking aggregated KPIs for the dashboard
            Map<String, Object> stats = Map.of(
                "companyName", profile.getCompanyName(),
                "kycStatus", profile.getKycStatus(),
                "todayRevenue", 4500.50,
                "activeBookings", 42,
                "availableSlots", 158,
                "totalLots", 2
            );
            return ResponseEntity.ok(stats);
        }).orElse(ResponseEntity.notFound().build());
    }
}
