package com.spotgrid.auth.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {
    private static final Logger logger = LoggerFactory.getLogger(NotificationService.class);

    public void sendOtp(String recipient, String otp) {
        // Mock implementation for OTP sending
        logger.info("=========================================");
        logger.info("MOCK OTP SENT");
        logger.info("To: {}", recipient);
        logger.info("OTP Code: {}", otp);
        logger.info("=========================================");
    }
}
