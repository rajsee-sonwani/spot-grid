package com.spotgrid.booking.controller;

import com.spotgrid.booking.dto.ReservationRequest;
import com.spotgrid.booking.entity.Reservation;
import com.spotgrid.booking.repository.ReservationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/booking")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ReservationController {

    @Autowired
    private ReservationRepository reservationRepository;

    @PostMapping("/reserve")
    public ResponseEntity<?> reserveSlot(@RequestBody ReservationRequest request) {
        Reservation res = new Reservation();
        res.setDriverId(UUID.fromString("123e4567-e89b-12d3-a456-426614174000")); // Hardcoded for mock phase
        res.setSlotId(request.getSlotId());
        res.setStartTime(request.getStartTime());
        res.setEndTime(request.getEndTime());
        res.setStatus("PENDING");
        
        Reservation saved = reservationRepository.save(res);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirmReservation(@PathVariable UUID id) {
        return reservationRepository.findById(id).map(res -> {
            res.setStatus("CONFIRMED");
            res.setQrToken(UUID.randomUUID().toString()); // Generate mock QR payload
            reservationRepository.save(res);
            return ResponseEntity.ok(res);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/scan")
    public ResponseEntity<?> scanQrCode(@RequestParam String qrToken) {
        return reservationRepository.findByQrToken(qrToken).map(res -> {
            if ("CONFIRMED".equals(res.getStatus())) {
                res.setStatus("ACTIVE"); // Entry
            } else if ("ACTIVE".equals(res.getStatus())) {
                res.setStatus("COMPLETED"); // Exit
            } else {
                return ResponseEntity.badRequest().body("Invalid reservation state.");
            }
            reservationRepository.save(res);
            return ResponseEntity.ok(res);
        }).orElse(ResponseEntity.badRequest().body("Invalid QR Token."));
    }
}
