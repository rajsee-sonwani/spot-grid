package com.spotgrid.notification.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Service
public class RedisMessageSubscriber implements MessageListener {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Override
    public void onMessage(Message message, byte[] pattern) {
        String channel = new String(message.getChannel(), StandardCharsets.UTF_8);
        String body = new String(message.getBody(), StandardCharsets.UTF_8);
        
        System.out.println("Received message on Redis channel: " + channel + " -> " + body);
        
        if ("occupancy-updates".equals(channel)) {
            // Broadcast over WebSocket to all subscribed clients
            messagingTemplate.convertAndSend("/topic/occupancy", body);
        }
    }
}
