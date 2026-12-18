package com.spotgrid.parking.repository;

import com.spotgrid.parking.entity.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ParkingLotRepository extends JpaRepository<ParkingLot, UUID> {
    
    // Uses PostGIS ST_DWithin to find lots within a certain radius (in meters)
    @Query(value = "SELECT * FROM parking_lots pl " +
                   "WHERE ST_DWithin(pl.location, ST_MakePoint(:lng, :lat)::geography, :radius) " +
                   "AND pl.deleted_at IS NULL", 
           nativeQuery = true)
    List<ParkingLot> findLotsWithinRadius(@Param("lat") double lat, 
                                          @Param("lng") double lng, 
                                          @Param("radius") double radiusMeters);
}
