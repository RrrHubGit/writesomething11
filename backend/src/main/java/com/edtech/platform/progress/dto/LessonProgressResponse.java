package com.edtech.platform.progress.dto;

import java.time.LocalDateTime;

public class LessonProgressResponse {

    private Long lessonId;
    private String lessonTitle;
    private Integer lessonOrder;
    private boolean completed;
    private LocalDateTime completedAt;
    private LocalDateTime lastAccessedAt;
    private long timeSpentSeconds;
    private String notes;
    private Long courseId;
    private String courseTitle;
    private boolean freePreview;

    public LessonProgressResponse(
            Long lessonId,
            String lessonTitle,
            Integer lessonOrder,
            boolean completed,
            LocalDateTime completedAt,
            LocalDateTime lastAccessedAt
    ) {
        this(
                lessonId,
                lessonTitle,
                lessonOrder,
                completed,
                completedAt,
                lastAccessedAt,
                0L,
                null,
                null,
                null,
                false
        );
    }

    public LessonProgressResponse(
            Long lessonId,
            String lessonTitle,
            Integer lessonOrder,
            boolean completed,
            LocalDateTime completedAt,
            LocalDateTime lastAccessedAt,
            long timeSpentSeconds,
            String notes,
            Long courseId,
            String courseTitle,
            boolean freePreview
    ) {
        this.lessonId = lessonId;
        this.lessonTitle = lessonTitle;
        this.lessonOrder = lessonOrder;
        this.completed = completed;
        this.completedAt = completedAt;
        this.lastAccessedAt = lastAccessedAt;
        this.timeSpentSeconds = timeSpentSeconds;
        this.notes = notes;
        this.courseId = courseId;
        this.courseTitle = courseTitle;
        this.freePreview = freePreview;
    }

    public Long getLessonId() {
        return lessonId;
    }

    public String getLessonTitle() {
        return lessonTitle;
    }

    public Integer getLessonOrder() {
        return lessonOrder;
    }

    public boolean isCompleted() {
        return completed;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public LocalDateTime getLastAccessedAt() {
        return lastAccessedAt;
    }

    public long getTimeSpentSeconds() {
        return timeSpentSeconds;
    }

    public String getNotes() {
        return notes;
    }

    public Long getCourseId() {
        return courseId;
    }

    public String getCourseTitle() {
        return courseTitle;
    }

    public boolean isFreePreview() {
        return freePreview;
    }
}
