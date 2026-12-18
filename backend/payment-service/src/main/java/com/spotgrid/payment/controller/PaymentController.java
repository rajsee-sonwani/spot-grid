package com.spotgrid.payment.controller;

import com.spotgrid.payment.dto.PaymentRequest;
import com.spotgrid.payment.entity.Payment;
import com.spotgrid.payment.entity.Wallet;
import com.spotgrid.payment.repository.PaymentRepository;
import com.spotgrid.payment.repository.WalletRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payment")
@CrossOrigin(origins = "*", maxAge = 3600)
public class PaymentController {

    @Autowired
    private PaymentRepository paymentRepository;

    @Autowired
    private WalletRepository walletRepository;

    @GetMapping("/wallet")
    public ResponseEntity<?> getWallet() {
        // Hardcoded user id matching our seed data
        UUID userId = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
        return walletRepository.findByUserId(userId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/intent")
    public ResponseEntity<?> createIntent(@RequestBody PaymentRequest request) {
        Payment payment = new Payment();
        payment.setReservationId(request.getReservationId());
        payment.setAmount(request.getAmount());
        payment.setPaymentMethod(request.getPaymentMethod());
        payment.setStatus("INITIATED");
        
        return ResponseEntity.ok(paymentRepository.save(payment));
    }

    @PostMapping("/{id}/confirm")
    public ResponseEntity<?> confirmPayment(@PathVariable UUID id) {
        return paymentRepository.findById(id).map(payment -> {
            
            if ("WALLET".equals(payment.getPaymentMethod())) {
                UUID userId = UUID.fromString("123e4567-e89b-12d3-a456-426614174000");
                Wallet wallet = walletRepository.findByUserId(userId).orElseThrow();
                
                if (wallet.getBalanceAmount().compareTo(payment.getAmount()) < 0) {
                    return ResponseEntity.badRequest().body("Insufficient wallet balance");
                }
                wallet.setBalanceAmount(wallet.getBalanceAmount().subtract(payment.getAmount()));
                walletRepository.save(wallet);
            }

            payment.setStatus("SUCCESS");
            paymentRepository.save(payment);
            
            // In a real system, we'd fire a Kafka event here for booking-service
            // For now, the frontend orchestrates the confirm call to booking-service

            return ResponseEntity.ok(payment);
        }).orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/external/process")
    public ResponseEntity<?> processExternalPayment(@RequestBody java.util.Map<String, Object> payload) throws InterruptedException {
        // Simulate a call to Stripe/Razorpay
        String cardNumber = (String) payload.getOrDefault("cardNumber", "");
        
        // Simulate network latency for payment processing (1.5 seconds)
        Thread.sleep(1500);

        if (cardNumber.startsWith("4242")) {
            // Mock successful charge
            return ResponseEntity.ok(java.util.Map.of(
                "status", "SUCCESS",
                "transactionId", "txn_" + UUID.randomUUID().toString().replace("-", ""),
                "amountProcessed", payload.get("amount"),
                "message", "Payment processed successfully via MockStripe"
            ));
        } else {
            // Mock failure
            return ResponseEntity.badRequest().body(java.util.Map.of(
                "status", "FAILED",
                "message", "Your card was declined."
            ));
        }
    }
}
