package com.spotgrid.booking.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public class ReservationRequest {
    private UUID slotId;
    private OffsetDateTime startTime;
    private OffsetDateTime endTime;

    public UUID getSlotId() { return slotId; }
    public void setSlotId(UUID slotId) { this.slotId = slotId; }
    public OffsetDateTime getStartTime() { return startTime; }
    public void setStartTime(OffsetDateTime startTime) { this.startTime = startTime; }
    public OffsetDateTime getEndTime() { return endTime; }
    public void setEndTime(OffsetDateTime endTime) { this.endTime = endTime; }
}
