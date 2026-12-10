
package com.edtech.platform.blog.controller;

import com.edtech.platform.blog.dto.BlogImageStorageSummaryResponse;
import com.edtech.platform.blog.service.BlogImageStorageSummaryService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/blog-images")
public class BlogImageStorageSummaryController {

    private final BlogImageStorageSummaryService summaryService;

    public BlogImageStorageSummaryController(
            BlogImageStorageSummaryService summaryService) {

        this.summaryService = summaryService;
    }

    @GetMapping("/storage-summary")
    public ResponseEntity<BlogImageStorageSummaryResponse>
            getStorageSummary() {

        BlogImageStorageSummaryResponse summary =
                summaryService.getStorageSummary();

        return ResponseEntity.ok(summary);
    }
}
