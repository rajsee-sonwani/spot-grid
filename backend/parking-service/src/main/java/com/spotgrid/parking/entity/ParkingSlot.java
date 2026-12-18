package com.spotgrid.parking.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;
import com.fasterxml.jackson.annotation.JsonIgnore;

@Entity
@Table(name = "parking_slots")
public class ParkingSlot {
    @Id
    @GeneratedValue
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "floor_id", nullable = false)
    @JsonIgnore
    private ParkingFloor parkingFloor;

    @Column(name = "slot_number", nullable = false)
    private String slotNumber;

    @Column(name = "vehicle_type", nullable = false)
    private String vehicleType = "CAR";

    @Column(name = "is_ev", nullable = false)
    private Boolean isEv = false;

    @Column(nullable = false)
    private String status = "VACANT";

    @Column(name = "created_at", insertable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private OffsetDateTime updatedAt;

    @Column(name = "deleted_at")
    private OffsetDateTime deletedAt;

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public ParkingFloor getParkingFloor() { return parkingFloor; }
    public void setParkingFloor(ParkingFloor parkingFloor) { this.parkingFloor = parkingFloor; }
    public String getSlotNumber() { return slotNumber; }
    public void setSlotNumber(String slotNumber) { this.slotNumber = slotNumber; }
    public String getVehicleType() { return vehicleType; }
    public void setVehicleType(String vehicleType) { this.vehicleType = vehicleType; }
    public Boolean getIsEv() { return isEv; }
    public void setIsEv(Boolean isEv) { this.isEv = isEv; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
