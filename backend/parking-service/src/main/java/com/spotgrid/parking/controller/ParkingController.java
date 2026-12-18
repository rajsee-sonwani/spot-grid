package com.spotgrid.parking.controller;

import com.spotgrid.parking.dto.ParkingLotDto;
import com.spotgrid.parking.entity.ParkingLot;
import com.spotgrid.parking.repository.ParkingLotRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/parking")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ParkingController {

    @Autowired
    private ParkingLotRepository parkingLotRepository;

    @GetMapping("/nearby")
    public ResponseEntity<List<ParkingLotDto>> getNearbyParking(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "5000") double radius) { // default 5km radius
        
        List<ParkingLot> lots = parkingLotRepository.findLotsWithinRadius(lat, lng, radius);
        
        List<ParkingLotDto> dtos = lots.stream().map(lot -> {
            // JTS Point.getY() is Latitude, getX() is Longitude
            return new ParkingLotDto(
                lot.getId(),
                lot.getName(),
                lot.getAddress(),
                lot.getLocation().getY(),
                lot.getLocation().getX(),
                lot.getTotalSlots(),
                lot.getStatus()
            );
        }).collect(Collectors.toList());

        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/lots/{id}")
    public ResponseEntity<?> getParkingLotDetails(@PathVariable UUID id) {
        return parkingLotRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }
}
