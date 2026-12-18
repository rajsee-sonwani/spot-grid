package com.spotgrid.payment.dto;

import java.math.BigDecimal;
import java.util.UUID;

public class PaymentRequest {
    private UUID reservationId;
    private BigDecimal amount;
    private String paymentMethod;

    public UUID getReservationId() { return reservationId; }
    public void setReservationId(UUID reservationId) { this.reservationId = reservationId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getPaymentMethod() { return paymentMethod; }
    public void setPaymentMethod(String paymentMethod) { this.paymentMethod = paymentMethod; }
}
