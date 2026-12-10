
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.entity.BlogImage;
import com.edtech.platform.blog.service.BlogImageAccessService;
import com.edtech.platform.blog.service.BlogImageStorageService;
import com.edtech.platform.blog.service.BlogImageUploadService;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/blog-images")
public class BlogImageController {

    private final BlogImageStorageService imageStorageService;
    private final BlogImageUploadService imageUploadService;
    private final BlogImageAccessService imageAccessService;

    public BlogImageController(
        BlogImageStorageService imageStorageService,
        BlogImageUploadService imageUploadService,
        BlogImageAccessService imageAccessService) {

    this.imageStorageService = imageStorageService;
    this.imageUploadService = imageUploadService;
    this.imageAccessService = imageAccessService;
}

    // Upload image and save ownership metadata.
    @PostMapping(
            value = "/upload",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<Map<String, Object>> uploadImage(
            @RequestParam("file") MultipartFile file) {

        BlogImage image =
                imageUploadService.uploadImage(file);

        String imageUrl =
                "/api/blog-images/" + image.getFilename();

        return ResponseEntity.ok(
                Map.of(
                        "message", "Image uploaded successfully",
                        "imageId", image.getId(),
                        "filename", image.getFilename(),
                        "imageUrl", imageUrl,
                        "contentType", image.getContentType(),
                        "fileSize", image.getFileSize()
                )
        );
    }

    // Retrieve image.
    @GetMapping("/{filename}")
public ResponseEntity<Resource> getImage(
        @PathVariable String filename) {

    imageAccessService.validateImageAccess(filename);

    Resource image = imageStorageService.loadImage(filename);

    MediaType mediaType;

    if (filename.endsWith(".png")) {
        mediaType = MediaType.IMAGE_PNG;
    } else if (filename.endsWith(".webp")) {
        mediaType = MediaType.parseMediaType("image/webp");
    } else {
        mediaType = MediaType.IMAGE_JPEG;
    }

    return ResponseEntity.ok()
            .contentType(mediaType)
            .header(
                    HttpHeaders.CONTENT_DISPOSITION,
                    "inline; filename=\"" + filename + "\""
            )
            .body(image);
}
}
