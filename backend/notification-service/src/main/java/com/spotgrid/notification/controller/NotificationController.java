package com.spotgrid.notification.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
@CrossOrigin(origins = "*", maxAge = 3600)
public class NotificationController {

    @Autowired
    private RedisTemplate<String, Object> redisTemplate;

    @Autowired
    private com.spotgrid.notification.service.SmsService smsService;

    @PostMapping("/simulate-occupancy")
    public ResponseEntity<?> simulateOccupancy(@RequestBody java.util.Map<String, Object> payload) {
        String lotId = (String) payload.get("lotId");
        String message = "Lot " + lotId + " occupancy updated: " + payload.get("status");
        
        // Publish to redis
        redisTemplate.convertAndSend("occupancy-updates", message);
        
        return ResponseEntity.ok("Published");
    }

    @PostMapping("/send-sms")
    public ResponseEntity<?> sendSms(@RequestBody java.util.Map<String, String> payload) {
        String phone = payload.get("phone");
        String message = payload.get("message");
        
        smsService.sendSms(phone, message);
        
        return ResponseEntity.ok("SMS sent successfully (simulated)");
    }
}
