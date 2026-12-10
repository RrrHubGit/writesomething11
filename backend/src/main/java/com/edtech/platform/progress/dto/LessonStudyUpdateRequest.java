package com.edtech.platform.progress.dto;

public class LessonStudyUpdateRequest {

    private Long addSeconds;
    private String notes;

    public Long getAddSeconds() {
        return addSeconds;
    }

    public void setAddSeconds(Long addSeconds) {
        this.addSeconds = addSeconds;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }
}
