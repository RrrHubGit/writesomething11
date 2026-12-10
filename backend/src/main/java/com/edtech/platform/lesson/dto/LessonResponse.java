
package com.edtech.platform.lesson.dto;

import java.time.LocalDateTime;

public class LessonResponse {

    private Long id;
    private Long courseId;
    private String title;
    private String content;
    private String videoUrl;
    private Integer lessonOrder;
    private boolean freePreview;
    private LocalDateTime createdAt;

    public LessonResponse(
            Long id,
            Long courseId,
            String title,
            String content,
            String videoUrl,
            Integer lessonOrder,
            boolean freePreview,
            LocalDateTime createdAt
    ) {
        this.id = id;
        this.courseId = courseId;
        this.title = title;
        this.content = content;
        this.videoUrl = videoUrl;
        this.lessonOrder = lessonOrder;
        this.freePreview = freePreview;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public String getVideoUrl() {
        return videoUrl;
    }

    public Integer getLessonOrder() {
        return lessonOrder;
    }

    public boolean isFreePreview() {
        return freePreview;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
