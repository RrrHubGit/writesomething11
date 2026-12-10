
package com.edtech.platform.handwriting.dto;

import com.edtech.platform.handwriting.enums.HandwritingAttemptStatus;
import java.time.LocalDateTime;

public class HandwritingAttemptResponse {

    private Long id;
    private Long exerciseId;
    private String exerciseTitle;
    private Integer attemptNumber;
    private HandwritingAttemptStatus status;
    private String studentRemarks;
    private LocalDateTime submittedAt;
    private boolean feedbackAvailable;

    public HandwritingAttemptResponse() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getExerciseId() { return exerciseId; }
    public void setExerciseId(Long exerciseId) { this.exerciseId = exerciseId; }

    public String getExerciseTitle() { return exerciseTitle; }
    public void setExerciseTitle(String exerciseTitle) { this.exerciseTitle = exerciseTitle; }

    public Integer getAttemptNumber() { return attemptNumber; }
    public void setAttemptNumber(Integer attemptNumber) { this.attemptNumber = attemptNumber; }

    public HandwritingAttemptStatus getStatus() { return status; }
    public void setStatus(HandwritingAttemptStatus status) { this.status = status; }

    public String getStudentRemarks() { return studentRemarks; }
    public void setStudentRemarks(String studentRemarks) { this.studentRemarks = studentRemarks; }

    public LocalDateTime getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(LocalDateTime submittedAt) { this.submittedAt = submittedAt; }

    public boolean isFeedbackAvailable() { return feedbackAvailable; }
    public void setFeedbackAvailable(boolean feedbackAvailable) { this.feedbackAvailable = feedbackAvailable; }
}
