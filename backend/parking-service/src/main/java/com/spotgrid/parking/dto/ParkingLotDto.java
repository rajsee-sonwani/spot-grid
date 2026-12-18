package com.spotgrid.parking.dto;

import java.util.UUID;

public class ParkingLotDto {
    private UUID id;
    private String name;
    private String address;
    private double lat;
    private double lng;
    private Integer totalSlots;
    private String status;

    public ParkingLotDto() {}

    public ParkingLotDto(UUID id, String name, String address, double lat, double lng, Integer totalSlots, String status) {
        this.id = id;
        this.name = name;
        this.address = address;
        this.lat = lat;
        this.lng = lng;
        this.totalSlots = totalSlots;
        this.status = status;
    }

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }
    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }
    public Integer getTotalSlots() { return totalSlots; }
    public void setTotalSlots(Integer totalSlots) { this.totalSlots = totalSlots; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
}
