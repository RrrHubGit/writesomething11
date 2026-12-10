
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogImageResponse;
import com.edtech.platform.blog.service.BlogImageLibraryService;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/blog-images")
public class BlogImageLibraryController {

    private final BlogImageLibraryService imageLibraryService;

    public BlogImageLibraryController(
            BlogImageLibraryService imageLibraryService) {

        this.imageLibraryService = imageLibraryService;
    }

    @GetMapping("/my-images")
    public ResponseEntity<Page<BlogImageResponse>> getMyImages(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<BlogImageResponse> images =
                imageLibraryService.getMyImages(page, size);

        return ResponseEntity.ok(images);
    }
}
