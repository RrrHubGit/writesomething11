
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.service.BlogImageDeletionService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/blog-images")
public class BlogImageDeletionController {

    private final BlogImageDeletionService deletionService;

    public BlogImageDeletionController(
            BlogImageDeletionService deletionService) {

        this.deletionService = deletionService;
    }

    @DeleteMapping("/{imageId}")
    public ResponseEntity<Map<String, String>> deleteImage(
            @PathVariable Long imageId) {

        deletionService.deleteImage(imageId);

        return ResponseEntity.ok(
                Map.of(
                        "message",
                        "Image deleted successfully."
                )
        );
    }
}
