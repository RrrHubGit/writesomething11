
package com.edtech.platform.handwriting.dto;

import java.time.LocalDateTime;

public class HandwritingFeedbackResponse {

    private Long id;
    private Long attemptId;
    private String studentName;
    private String reviewerName;
    private Double score;
    private String feedbackText;
    private LocalDateTime reviewedAt;

    public HandwritingFeedbackResponse() {
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAttemptId() { return attemptId; }
    public void setAttemptId(Long attemptId) { this.attemptId = attemptId; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getReviewerName() { return reviewerName; }
    public void setReviewerName(String reviewerName) { this.reviewerName = reviewerName; }

    public Double getScore() { return score; }
    public void setScore(Double score) { this.score = score; }

    public String getFeedbackText() { return feedbackText; }
    public void setFeedbackText(String feedbackText) { this.feedbackText = feedbackText; }

    public LocalDateTime getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(LocalDateTime reviewedAt) { this.reviewedAt = reviewedAt; }
}
