package com.edtech.platform.config;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Provides a public root and health check response so platform probes and
 * direct browser visits to the API root return 200 OK instead of 403.
 */
@RestController
public class RootHealthController {

    @GetMapping({"/", "/health"})
    public ResponseEntity<Map<String, String>> rootHealth() {
        return ResponseEntity.ok(Map.of(
                "service", "WRITE SOMETHING API",
                "status", "UP"
        ));
    }
}
