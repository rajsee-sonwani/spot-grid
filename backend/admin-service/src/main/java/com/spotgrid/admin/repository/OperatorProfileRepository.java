package com.spotgrid.admin.repository;

import com.spotgrid.admin.entity.OperatorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface OperatorProfileRepository extends JpaRepository<OperatorProfile, UUID> {
    Optional<OperatorProfile> findByUserId(UUID userId);
}
