package com.spotgrid.notification.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class SmsService {
    private static final Logger logger = LoggerFactory.getLogger(SmsService.class);

    public void sendSms(String phoneNumber, String message) {
        // Mock external SMS provider like Twilio
        logger.info("=================================================");
        logger.info("MOCK TWILIO SMS PROVIDER - MESSAGE SENT");
        logger.info("TO: {}", phoneNumber);
        logger.info("BODY: {}", message);
        logger.info("=================================================");
    }
}
